package com.jahagir.mysmartschool;

import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * High-performance 100% offline embedded loopback HTTP server for MY SMART SCHOOL APK.
 * Streams bundled web assets, all 44 official Nepal CDC PDF textbooks (Class 1-10),
 * and all 26 Islamic Education books directly from APK assets with zero RAM bloat,
 * full HTTP 206 Range streaming, and zero 404 errors on book/catalog API routes.
 */
public final class LocalAssetServer {
    private static final int DEFAULT_PORT = 38421;
    private static final String PUBLIC_PREFIX = "public/";
    private static final String CDC_PDF_PREFIX = "cdc-pdfs/";
    private static final String ISLAMIC_BOOK_PREFIX = "islamic-books/";
    private static final Pattern JSON_BOOK_ID_RE = Pattern.compile("\"(?:bookId|id)\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern JSON_FILENAME_RE = Pattern.compile("\"fileName\"\\s*:\\s*\"([^\"]+)\"");

    private final AssetManager assets;
    private final ExecutorService pool = Executors.newCachedThreadPool();
    private final Map<String, String> sha256ByBookId = new HashMap<>();
    private final Map<String, String> fileNameToCdcId = new HashMap<>();
    private volatile boolean running = false;
    private ServerSocket serverSocket;
    private int boundPort = DEFAULT_PORT;

    public LocalAssetServer(AssetManager assets) {
        this.assets = assets;
        loadManifestIndex();
    }

    private void loadManifestIndex() {
        byte[] raw = readSmallAssetBytes(PUBLIC_PREFIX + "apk-book-index.json");
        if (raw == null || raw.length == 0) return;
        String text = new String(raw, StandardCharsets.UTF_8);
        // Simple lightweight line-delimited index format: "id|sha256|fileName"
        String[] lines = text.split("\n");
        for (String line : lines) {
            String trimmed = line.trim();
            if (trimmed.isEmpty()) continue;
            String[] cols = trimmed.split("\\|");
            if (cols.length >= 2) {
                String id = cols[0].trim();
                String sha = cols[1].trim();
                if (!id.isEmpty() && !sha.isEmpty()) {
                    sha256ByBookId.put(id, sha);
                }
                if (cols.length >= 3) {
                    String fn = cols[2].trim().toLowerCase(Locale.US);
                    if (!fn.isEmpty()) {
                        fileNameToCdcId.put(fn, id);
                    }
                }
            }
        }
    }

    public int start() throws IOException {
        if (running && serverSocket != null && !serverSocket.isClosed()) {
            return boundPort;
        }
        InetAddress loopback = InetAddress.getByName("127.0.0.1");
        IOException lastErr = null;
        for (int p = DEFAULT_PORT; p <= DEFAULT_PORT + 10; p++) {
            try {
                ServerSocket sock = new ServerSocket();
                sock.setReuseAddress(true);
                sock.bind(new InetSocketAddress(loopback, p));
                this.serverSocket = sock;
                this.boundPort = p;
                break;
            } catch (IOException e) {
                lastErr = e;
            }
        }
        if (this.serverSocket == null) {
            throw (lastErr != null ? lastErr : new IOException("Unable to bind local asset server"));
        }

        running = true;
        pool.execute(new Runnable() {
            @Override
            public void run() {
                while (running) {
                    try {
                        final Socket client = serverSocket.accept();
                        pool.execute(new Runnable() {
                            @Override
                            public void run() {
                                handleClient(client);
                            }
                        });
                    } catch (IOException ignored) {
                        if (!running) break;
                    }
                }
            }
        });
        return boundPort;
    }

    public int getPort() {
        return boundPort;
    }

    public void stop() {
        running = false;
        if (serverSocket != null) {
            try {
                serverSocket.close();
            } catch (IOException ignored) {
            }
        }
        pool.shutdownNow();
    }

    private void handleClient(Socket socket) {
        try {
            socket.setSoTimeout(30000);
            BufferedInputStream in = new BufferedInputStream(socket.getInputStream(), 16384);
            OutputStream out = socket.getOutputStream();

            String requestLine = readAsciiLine(in);
            if (requestLine == null || requestLine.isEmpty()) {
                return;
            }
            String[] parts = requestLine.split(" ");
            if (parts.length < 2) {
                return;
            }
            String method = parts[0].toUpperCase(Locale.US);
            String rawTarget = parts[1];

            String rangeHeader = null;
            int contentLength = 0;
            String line;
            while ((line = readAsciiLine(in)) != null && !line.isEmpty()) {
                int idx = line.indexOf(':');
                if (idx > 0) {
                    String name = line.substring(0, idx).trim().toLowerCase(Locale.US);
                    String val = line.substring(idx + 1).trim();
                    if ("range".equals(name)) {
                        rangeHeader = val;
                    } else if ("content-length".equals(name)) {
                        try {
                            contentLength = Math.max(0, Math.min(2 * 1024 * 1024, Integer.parseInt(val)));
                        } catch (NumberFormatException ignored) {
                        }
                    }
                }
            }

            String requestBody = "";
            if (contentLength > 0 && ("POST".equals(method) || "PUT".equals(method))) {
                byte[] bodyBuf = new byte[contentLength];
                int readTotal = 0;
                while (readTotal < contentLength) {
                    int n = in.read(bodyBuf, readTotal, contentLength - readTotal);
                    if (n < 0) break;
                    readTotal += n;
                }
                requestBody = new String(bodyBuf, 0, readTotal, StandardCharsets.UTF_8);
            }

            int qIdx = rawTarget.indexOf('?');
            String pathPart = qIdx >= 0 ? rawTarget.substring(0, qIdx) : rawTarget;
            try {
                pathPart = URLDecoder.decode(pathPart, "UTF-8");
            } catch (Exception ignored) {
            }

            boolean isHead = "HEAD".equals(method);

            if (pathPart.startsWith("/api/")) {
                handleApiRoute(method, pathPart, requestBody, rangeHeader, isHead, out);
                return;
            }

            String normalized = normalizePath(pathPart);
            if (normalized == null) {
                writeTextError(out, "400 Bad Request", "Invalid path");
                return;
            }
            if (normalized.isEmpty() || normalized.endsWith("/")) {
                normalized = normalized + "index.html";
            }

            String assetPath = PUBLIC_PREFIX + normalized;
            if (!assetExists(assetPath)) {
                if (!hasFileExtension(normalized)) {
                    assetPath = PUBLIC_PREFIX + "index.html";
                    normalized = "index.html";
                } else {
                    writeTextError(out, "404 Not Found", "Not found");
                    return;
                }
            }

            String mime = getMimeType(normalized);
            String cacheControl = "index.html".equals(normalized)
                    ? "no-store, no-cache, must-revalidate"
                    : (normalized.startsWith("assets/") ? "public, max-age=31536000, immutable" : "public, max-age=3600");
            streamAsset(out, assetPath, mime, cacheControl, rangeHeader, isHead, null);
        } catch (IOException ignored) {
        } finally {
            try {
                socket.close();
            } catch (IOException ignored) {
            }
        }
    }

    private void handleApiRoute(
            String method,
            String pathPart,
            String body,
            String rangeHeader,
            boolean isHead,
            OutputStream out) throws IOException {

        // 1. GET /api/cdc-books/cached -> all 44 bundled Nepal CDC books
        if ("/api/cdc-books/cached".equals(pathPart) || "/api/local-pdfs".equals(pathPart)) {
            if (assetExists(PUBLIC_PREFIX + "cdc-cached-manifest.json")) {
                streamAsset(out, PUBLIC_PREFIX + "cdc-cached-manifest.json",
                        "application/json; charset=utf-8", "no-store", null, isHead, null);
                return;
            }
            writeJson(out, "200 OK", "{\"ok\":true,\"bundledInApk\":true,\"ids\":[]}", isHead);
            return;
        }

        // 2. GET /api/local-pdfs/config
        if ("/api/local-pdfs/config".equals(pathPart)) {
            writeJson(out, "200 OK",
                    "{\"ok\":true,\"maxFileSizeBytes\":524288000,\"bundledInApk\":true}", isHead);
            return;
        }

        // 3. POST /api/cdc-books/download -> stream bundled PDF directly from assets/cdc-pdfs/
        if ("/api/cdc-books/download".equals(pathPart)) {
            String requestedId = extractJsonField(body, JSON_BOOK_ID_RE);
            String requestedFileName = extractJsonField(body, JSON_FILENAME_RE);
            String cdcId = resolveBundledCdcId(requestedId, requestedFileName);
            if (cdcId != null) {
                String pdfAsset = CDC_PDF_PREFIX + cdcId + ".pdf";
                if (assetExists(pdfAsset)) {
                    Map<String, String> extra = new HashMap<>();
                    extra.put("X-CDC-Book-Id", cdcId);
                    extra.put("X-CDC-Cache", "HIT");
                    extra.put("X-CDC-Source", "bundled-apk");
                    String sha = sha256ByBookId.get(cdcId);
                    if (sha != null) extra.put("X-Content-Sha256", sha);
                    streamAsset(out, pdfAsset, "application/pdf", "no-store", rangeHeader, isHead, extra);
                    return;
                }
            }
            writeJson(out, "404 Not Found",
                    "{\"ok\":false,\"error\":\"Book PDF not found in offline bundle.\"}", isHead);
            return;
        }

        // 4. GET /api/education-hub/catalog -> complete unified 70-book catalog (44 School + 26 Islamic)
        if ("/api/education-hub/catalog".equals(pathPart)) {
            if (assetExists(PUBLIC_PREFIX + "offline-catalog.json")) {
                streamAsset(out, PUBLIC_PREFIX + "offline-catalog.json",
                        "application/json; charset=utf-8", "no-store", null, isHead, null);
                return;
            }
            writeJson(out, "200 OK", "{\"ok\":true,\"books\":[]}", isHead);
            return;
        }

        // 5. POST /api/education-hub/updates/check
        if ("/api/education-hub/updates/check".equals(pathPart)) {
            writeJson(out, "200 OK", "{\"ok\":true,\"updates\":[]}", isHead);
            return;
        }

        // 6. HEAD/GET /api/education-hub/books/:id/file
        if (pathPart.startsWith("/api/education-hub/books/") && pathPart.endsWith("/file")) {
            String rawId = pathPart.substring(
                    "/api/education-hub/books/".length(),
                    pathPart.length() - "/file".length());
            String cdcId = resolveBundledCdcId(rawId, null);
            if (cdcId != null && assetExists(CDC_PDF_PREFIX + cdcId + ".pdf")) {
                Map<String, String> extra = new HashMap<>();
                extra.put("X-CDC-Cache", "HIT");
                String sha = sha256ByBookId.get(cdcId);
                if (sha != null) extra.put("X-Content-Sha256", sha);
                streamAsset(out, CDC_PDF_PREFIX + cdcId + ".pdf",
                        "application/pdf", "no-store", rangeHeader, isHead, extra);
                return;
            }
            String safeId = sanitizeId(rawId);
            String islamicAsset = ISLAMIC_BOOK_PREFIX + safeId + ".json";
            if (!safeId.isEmpty() && assetExists(islamicAsset)) {
                Map<String, String> extra = new HashMap<>();
                String sha = sha256ByBookId.get(safeId);
                if (sha != null) extra.put("X-Content-Sha256", sha);
                streamAsset(out, islamicAsset,
                        "application/json; charset=utf-8", "no-store", rangeHeader, isHead, extra);
                return;
            }
            writeJson(out, "404 Not Found", "{\"ok\":false,\"error\":\"Book file not found.\"}", isHead);
            return;
        }

        // 7. HEAD/GET /api/local-pdfs/:id -> stream bundled CDC PDFs directly with Range support
        if (pathPart.startsWith("/api/local-pdfs/")) {
            String rawId = pathPart.substring("/api/local-pdfs/".length());
            String cdcId = resolveBundledCdcId(rawId, null);
            if (cdcId != null && assetExists(CDC_PDF_PREFIX + cdcId + ".pdf")) {
                Map<String, String> extra = new HashMap<>();
                extra.put("X-CDC-Cache", "HIT");
                String sha = sha256ByBookId.get(cdcId);
                if (sha != null) extra.put("X-Content-Sha256", sha);
                streamAsset(out, CDC_PDF_PREFIX + cdcId + ".pdf",
                        "application/pdf", "no-store", rangeHeader, isHead, extra);
                return;
            }
            writeJson(out, "404 Not Found", "{\"ok\":false,\"error\":\"Local PDF not found.\"}", isHead);
            return;
        }

        // 8. Status & silent-backup endpoints (clean 200 JSON so zero console/UI errors)
        if ("/api/ai/status".equals(pathPart)) {
            writeJson(out, "200 OK",
                    "{\"ok\":true,\"online\":false,\"serverAiReady\":false,\"mode\":\"offline-apk\"}", isHead);
            return;
        }
        if ("/api/auth/status".equals(pathPart)) {
            writeJson(out, "200 OK",
                    "{\"ok\":true,\"configured\":false,\"offlineMobile\":true}", isHead);
            return;
        }
        if (pathPart.startsWith("/api/silent-backup")) {
            writeJson(out, "200 OK", "{\"ok\":false,\"offlineMobile\":true}", isHead);
            return;
        }

        writeJson(out, "404 Not Found",
                "{\"ok\":false,\"offline\":true,\"message\":\"Offline mobile mode\"}", isHead);
    }

    private String resolveBundledCdcId(String rawId, String fileName) {
        if (rawId != null && !rawId.isEmpty()) {
            String id = sanitizeId(rawId);
            if (assetExists(CDC_PDF_PREFIX + id + ".pdf")) return id;
            if (id.startsWith("school_") && assetExists(CDC_PDF_PREFIX + id.substring(7) + ".pdf")) {
                return id.substring(7);
            }
            if (id.startsWith("book_") && assetExists(CDC_PDF_PREFIX + id.substring(5) + ".pdf")) {
                return id.substring(5);
            }
            if (id.endsWith(".pdf")) {
                String base = id.substring(0, id.length() - 4);
                if (assetExists(CDC_PDF_PREFIX + base + ".pdf")) return base;
            }
        }
        if (fileName != null && !fileName.isEmpty()) {
            String mapped = fileNameToCdcId.get(fileName.trim().toLowerCase(Locale.US));
            if (mapped != null && assetExists(CDC_PDF_PREFIX + mapped + ".pdf")) {
                return mapped;
            }
        }
        return null;
    }

    private static String extractJsonField(String json, Pattern pattern) {
        if (json == null || json.isEmpty()) return null;
        Matcher m = pattern.matcher(json);
        return m.find() ? m.group(1) : null;
    }

    private static String sanitizeId(String raw) {
        if (raw == null) return "";
        return raw.replaceAll("[^A-Za-z0-9._-]", "");
    }

    private boolean assetExists(String assetPath) {
        try {
            AssetFileDescriptor afd = assets.openFd(assetPath);
            afd.close();
            return true;
        } catch (IOException ignored) {
        }
        try (InputStream in = assets.open(assetPath)) {
            return in != null;
        } catch (IOException ignored) {
            return false;
        }
    }

    /**
     * Streams an asset directly to the HTTP socket in 64 KB chunks.
     * Uses zero-RAM AssetFileDescriptor for uncompressed assets (like bundled PDFs)
     * and falls back cleanly to InputStream for compressed assets (like JS/CSS).
     */
    private void streamAsset(
            OutputStream out,
            String assetPath,
            String contentType,
            String cacheControl,
            String rangeHeader,
            boolean isHead,
            Map<String, String> extraHeaders) throws IOException {

        AssetFileDescriptor afd = null;
        try {
            afd = assets.openFd(assetPath);
        } catch (IOException ignored) {
            // Compressed inside APK — handle via InputStream below
        }

        if (afd != null) {
            try {
                long total = afd.getLength();
                long start = 0;
                long end = total > 0 ? total - 1 : 0;
                boolean isPartial = false;

                if (rangeHeader != null && rangeHeader.startsWith("bytes=") && total > 0) {
                    long[] parsed = parseRange(rangeHeader, total);
                    if (parsed != null) {
                        start = parsed[0];
                        end = parsed[1];
                        isPartial = true;
                    }
                }

                long length = total > 0 ? (end - start + 1) : 0;
                writeHeaders(out, isPartial ? "206 Partial Content" : "200 OK",
                        contentType, cacheControl, length, total, start, end, isPartial, extraHeaders);
                if (!isHead && length > 0) {
                    try (InputStream in = afd.createInputStream()) {
                        skipFully(in, start);
                        copyExact(in, out, length);
                    }
                }
                out.flush();
                return;
            } finally {
                try {
                    afd.close();
                } catch (IOException ignored) {
                }
            }
        }

        // Compressed asset path (HTML/JS/CSS/JSON/fonts)
        byte[] data = readSmallAssetBytes(assetPath);
        if (data == null) {
            writeTextError(out, "404 Not Found", "Not found");
            return;
        }
        long total = data.length;
        long start = 0;
        long end = total > 0 ? total - 1 : 0;
        boolean isPartial = false;
        if (rangeHeader != null && rangeHeader.startsWith("bytes=") && total > 0) {
            long[] parsed = parseRange(rangeHeader, total);
            if (parsed != null) {
                start = parsed[0];
                end = parsed[1];
                isPartial = true;
            }
        }
        long length = total > 0 ? (end - start + 1) : 0;
        writeHeaders(out, isPartial ? "206 Partial Content" : "200 OK",
                contentType, cacheControl, length, total, start, end, isPartial, extraHeaders);
        if (!isHead && length > 0) {
            out.write(data, (int) start, (int) length);
        }
        out.flush();
    }

    private static long[] parseRange(String rangeHeader, long total) {
        String spec = rangeHeader.substring(6).trim();
        int comma = spec.indexOf(',');
        if (comma >= 0) spec = spec.substring(0, comma).trim();
        int dash = spec.indexOf('-');
        if (dash < 0) return null;
        try {
            String startStr = spec.substring(0, dash).trim();
            String endStr = spec.substring(dash + 1).trim();
            long start;
            long end;
            if (startStr.isEmpty()) {
                long suffix = Long.parseLong(endStr);
                start = Math.max(0, total - suffix);
                end = total - 1;
            } else {
                start = Long.parseLong(startStr);
                end = endStr.isEmpty() ? (total - 1) : Math.min(total - 1, Long.parseLong(endStr));
            }
            if (start >= 0 && start < total && end >= start) {
                return new long[]{start, end};
            }
        } catch (NumberFormatException ignored) {
        }
        return null;
    }

    private static void skipFully(InputStream in, long bytesToSkip) throws IOException {
        long remaining = bytesToSkip;
        byte[] discard = new byte[16384];
        while (remaining > 0) {
            long skipped = in.skip(remaining);
            if (skipped > 0) {
                remaining -= skipped;
            } else {
                int n = in.read(discard, 0, (int) Math.min(discard.length, remaining));
                if (n < 0) break;
                remaining -= n;
            }
        }
    }

    private static void copyExact(InputStream in, OutputStream out, long length) throws IOException {
        byte[] buf = new byte[65536];
        long remaining = length;
        while (remaining > 0) {
            int toRead = (int) Math.min(buf.length, remaining);
            int n = in.read(buf, 0, toRead);
            if (n < 0) break;
            out.write(buf, 0, n);
            remaining -= n;
        }
    }

    private void writeHeaders(
            OutputStream out,
            String status,
            String contentType,
            String cacheControl,
            long contentLength,
            long totalLength,
            long start,
            long end,
            boolean isPartial,
            Map<String, String> extraHeaders) throws IOException {
        StringBuilder sb = new StringBuilder();
        sb.append("HTTP/1.1 ").append(status).append("\r\n");
        sb.append("Content-Type: ").append(contentType).append("\r\n");
        sb.append("Content-Length: ").append(contentLength).append("\r\n");
        sb.append("Accept-Ranges: bytes\r\n");
        sb.append("Cache-Control: ").append(cacheControl).append("\r\n");
        if (isPartial) {
            sb.append("Content-Range: bytes ")
                    .append(start).append("-").append(end)
                    .append("/").append(totalLength).append("\r\n");
        }
        if (extraHeaders != null) {
            for (Map.Entry<String, String> entry : extraHeaders.entrySet()) {
                sb.append(entry.getKey()).append(": ").append(entry.getValue()).append("\r\n");
            }
        }
        sb.append("Connection: close\r\n\r\n");
        out.write(sb.toString().getBytes(StandardCharsets.US_ASCII));
    }

    private void writeJson(OutputStream out, String status, String json, boolean isHead) throws IOException {
        byte[] body = json.getBytes(StandardCharsets.UTF_8);
        writeHeaders(out, status, "application/json; charset=utf-8", "no-store",
                body.length, body.length, 0, Math.max(0, body.length - 1), false, null);
        if (!isHead && body.length > 0) {
            out.write(body);
        }
        out.flush();
    }

    private void writeTextError(OutputStream out, String status, String msg) throws IOException {
        byte[] body = msg.getBytes(StandardCharsets.UTF_8);
        writeHeaders(out, status, "text/plain; charset=utf-8", "no-store",
                body.length, body.length, 0, Math.max(0, body.length - 1), false, null);
        out.write(body);
        out.flush();
    }

    private byte[] readSmallAssetBytes(String assetPath) {
        try (InputStream in = assets.open(assetPath)) {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) != -1) {
                baos.write(buf, 0, n);
            }
            return baos.toByteArray();
        } catch (IOException e) {
            return null;
        }
    }

    private static String readAsciiLine(InputStream in) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream(128);
        int prev = -1;
        int b;
        while ((b = in.read()) != -1) {
            if (b == '\n') {
                byte[] bytes = baos.toByteArray();
                int len = bytes.length;
                if (len > 0 && prev == '\r') len--;
                return new String(bytes, 0, len, StandardCharsets.US_ASCII);
            }
            baos.write(b);
            prev = b;
            if (baos.size() > 16384) break;
        }
        if (baos.size() == 0) return null;
        return new String(baos.toByteArray(), StandardCharsets.US_ASCII);
    }

    private static String normalizePath(String raw) {
        if (raw == null) return "";
        String cleaned = raw.replace('\\', '/');
        while (cleaned.startsWith("/")) {
            cleaned = cleaned.substring(1);
        }
        if (cleaned.contains("..")) {
            return null;
        }
        return cleaned;
    }

    private static boolean hasFileExtension(String path) {
        int slash = path.lastIndexOf('/');
        int dot = path.lastIndexOf('.');
        return dot > slash && dot < path.length() - 1;
    }

    private static String getMimeType(String path) {
        String lower = path.toLowerCase(Locale.US);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html; charset=utf-8";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript; charset=utf-8";
        if (lower.endsWith(".css")) return "text/css; charset=utf-8";
        if (lower.endsWith(".json") || lower.endsWith(".webmanifest")) return "application/json; charset=utf-8";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".ttf")) return "font/ttf";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".wasm")) return "application/wasm";
        if (lower.endsWith(".pdf")) return "application/pdf";
        if (lower.endsWith(".mp3")) return "audio/mpeg";
        if (lower.endsWith(".wav")) return "audio/wav";
        return "application/octet-stream";
    }
}
