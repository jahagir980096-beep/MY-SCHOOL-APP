export type BilingualDisplayMode = 'both' | 'ne' | 'en';

export interface BiText {
  en: string;
  ne: string;
}

export interface GitPagePoint {
  heading: BiText;
  explanation: BiText;
  command?: string;
  example?: string;
}

export interface GitComparisonTable {
  title: BiText;
  headers: BiText[];
  rows: BiText[][];
}

export interface GitStudyPage {
  pageNumber: number;
  imageUrl: string;
  title: BiText;
  subtopic: BiText;
  summary: BiText;
  points: GitPagePoint[];
  table?: GitComparisonTable;
  interviewTip: BiText;
}

export type GitCommandCategory =
  | 'setup'
  | 'daily'
  | 'branch'
  | 'remote'
  | 'undo'
  | 'advanced'
  | 'github';

export interface GitCommandEntry {
  id: string;
  command: string;
  syntax: string;
  category: GitCommandCategory;
  safety: 'safe' | 'caution' | 'danger';
  whatItDoes: BiText;
  whenToUse: BiText;
  example: string;
  simulatedOutput: string;
}

export interface CodingConceptEntry {
  id: string;
  group: 'core' | 'languages' | 'architecture';
  title: BiText;
  whatItIs: BiText;
  realLifeExample: BiText;
  codeSnippet?: string;
}

export interface GitInterviewQaItem {
  id: string;
  pageRef: number;
  question: BiText;
  answer: BiText;
  command?: string;
}

export interface GitCodingQuizQuestion {
  id: string;
  question: BiText;
  options: BiText[];
  correctIndex: number;
  explanation: BiText;
}

export const GIT_STUDY_PAGES: readonly GitStudyPage[] = [
  {
    pageNumber: 1,
    imageUrl: '/assets/aistudio/IMG_2338_3b242690.jpeg',
    title: {
      en: 'Introduction to Git & GitHub',
      ne: 'Git र GitHub को परिचय',
    },
    subtopic: {
      en: 'What is VCS, Git, GitHub, CVCS vs DVCS',
      ne: 'VCS, Git, GitHub र यिनीहरू बीचको भिन्नता',
    },
    summary: {
      en: 'Git is a local Distributed Version Control System (DVCS) that tracks every change in your code even offline. GitHub is a cloud website where you host Git repositories, back up code, and collaborate with a team.',
      ne: 'Git तपाईंको कम्प्युटरमा अफलाइन चल्ने Version Control टूल हो, जसले कोडिङका हरेक परिवर्तन रेकर्ड गर्छ। GitHub चाहिँ अनलाइन क्लाउड प्लेटफर्म हो, जहाँ Git प्रोजेक्टहरू सुरक्षित राखिन्छ र टिमसँग मिलेर काम गरिन्छ।',
    },
    points: [
      {
        heading: { en: 'What is Git?', ne: 'Git के हो? यसको काम के हो?' },
        explanation: {
          en: 'Git is a distributed version control system (VCS) installed on your PC. It tracks code changes over time so multiple developers can work together without overwriting each other’s code.',
          ne: 'Git एउटा Distributed Version Control System (DVCS) सफ्टवेयर हो जुन तपाईंको कम्प्युटरमा राखिन्छ। यसले कोडमा गरिएको हरेक सानो-ठूलो परिवर्तनको इतिहास राख्छ र धेरै जनाले एउटै प्रोजेक्टमा काम गर्दा अरूको कोड बिग्रन दिँदैन।',
        },
        command: 'git --version',
      },
      {
        heading: { en: 'What is GitHub?', ne: 'GitHub के हो? यसको काम के हो?' },
        explanation: {
          en: 'GitHub is a cloud-based hosting service for Git repositories. It adds web collaboration tools like Pull Requests, Issues, Code Reviews, Actions (CI/CD), and project boards.',
          ne: 'GitHub इन्टरनेटमा आधारित क्लाउड सेवा हो जसले Git प्रोजेक्टहरू (Repositories) होस्ट गर्छ। यसबाट कोड ब्याकअप गर्न, टिमसँग सेयर गर्न, Pull Request, Issues, Code Review र ऑटोमेटिक Build/Deploy (Actions) गर्न मिल्छ।',
        },
      },
      {
        heading: { en: 'What is a Version Control System (VCS)?', ne: 'Version Control System (VCS) के हो?' },
        explanation: {
          en: 'A tool that records snapshots of your files over time. If a new change breaks your app, VCS lets you safely return to any earlier working version.',
          ne: 'फाइल वा कोडमा समयसँगै गरिएका हरेक परिवर्तनको रेकर्ड राख्ने प्रणालीलाई VCS भनिन्छ। पछि कोडमा गल्ती (Bug) आएमा सजिलै पुरानो सही भर्सनमा फर्किन सकिन्छ।',
        },
      },
      {
        heading: { en: 'CVCS vs DVCS', ne: 'Centralized (CVCS) र Distributed (DVCS) बीच फरक' },
        explanation: {
          en: 'In CVCS (like SVN, CVS), there is only one central server—if it goes down, work stops. In DVCS (like Git), every developer has a full copy of the repository with complete history, so you can work offline.',
          ne: 'CVCS (जस्तै SVN) मा एउटै मुख्य सर्भर हुन्छ—सर्भर बन्द भए काम रोकिन्छ। तर DVCS (Git) मा प्रत्येक डेभलपरको कम्प्युटरमा पूरा इतिहाससहित प्रोजेक्टको कपी हुन्छ, त्यसैले अफलाइनमा पनि काम गर्न मिल्छ।',
        },
      },
    ],
    table: {
      title: { en: 'Git vs GitHub (Quick Comparison)', ne: 'Git र GitHub बीच मुख्य भिन्नता' },
      headers: [
        { en: 'Feature', ne: 'विशेषता' },
        { en: 'Git', ne: 'Git' },
        { en: 'GitHub', ne: 'GitHub' },
      ],
      rows: [
        [
          { en: 'What it is', ne: 'यो के हो?' },
          { en: 'Version control tool (CLI software)', ne: 'भर्सन कन्ट्रोल टूल (कम्प्युटर सफ्टवेयर)' },
          { en: 'Cloud hosting platform (website)', ne: 'क्लाउड होस्टिङ प्लेटफर्म (वेबसाइट)' },
        ],
        [
          { en: 'Main Use', ne: 'मुख्य काम' },
          { en: 'Track & manage local code changes', ne: 'कोड परिवर्तन ट्र्याक र सेभ गर्ने' },
          { en: 'Host repos, backup & team collaboration', ne: 'कोड अनलाइन राख्ने र टिमसँग मिलेर काम गर्ने' },
        ],
        [
          { en: 'Works Offline?', ne: 'अफलाइन चल्छ?' },
          { en: 'Yes (runs locally on PC)', ne: 'हो, पूर्ण अफलाइन चल्छ' },
          { en: 'No (requires internet)', ne: 'चल्दैन (इन्टरनेट चाहिन्छ)' },
        ],
        [
          { en: 'Examples', ne: 'उदाहरण' },
          { en: 'git init, git add, git commit', ne: 'git init, git add, git commit' },
          { en: 'github.com, Pull Requests, Issues, Actions', ne: 'github.com, Pull Requests, Issues, Actions' },
        ],
      ],
    },
    interviewTip: {
      en: 'Remember in 1 line: Git is the local engine that tracks code history; GitHub is the online home where you upload and share Git projects.',
      ne: 'एक वाक्यमा सम्झनुहोस्: Git तपाईंको कम्प्युटरमा कोडको इतिहास राख्ने टूल हो, र GitHub त्यो कोडलाई अनलाइन सुरक्षित राख्ने र टिमसँग सेयर गर्ने वेबसाइट हो।',
    },
  },
  {
    pageNumber: 2,
    imageUrl: '/assets/aistudio/IMG_2339_5ba40396.jpeg',
    title: {
      en: 'Git Architecture & Working Flow',
      ne: 'Git को संरचना र काम गर्ने तरिका',
    },
    subtopic: {
      en: 'Working Directory → Staging Area → Local Repo → Remote Repo',
      ne: 'कोड एडिटदेखि GitHub पुशसम्मका ४ मुख्य चरणहरू',
    },
    summary: {
      en: 'Git moves your changes through 4 clear zones: Working Directory (where you edit), Staging Area (where you prepare files with git add), Local Repository (.git folder saved with git commit), and Remote Repository (GitHub synced with git push / git pull).',
      ne: 'Git मा कोड ४ चरण हुँदै जान्छ: १) Working Directory (फाइल एडिट गर्ने ठाउँ), २) Staging Area (`git add` गरेर पक्का गर्ने ठाउँ), ३) Local Repository (`git commit` गरेर कम्प्युटरमै सेभ हुने `.git` फोल्डर), र ४) Remote Repository (`git push` बाट GitHub मा पठाउने ठाउँ)।',
    },
    points: [
      {
        heading: { en: '1. Working Directory', ne: '१. Working Directory (काम गर्ने फोल्डर)' },
        explanation: {
          en: 'Your actual project folder on your computer where you create, edit, and delete code files.',
          ne: 'तपाईंको कम्प्युटरको वास्तविक प्रोजेक्ट फोल्डर जहाँ तपाईं कोड लेख्नुहुन्छ र फाइल परिवर्तन गर्नुहुन्छ।',
        },
      },
      {
        heading: { en: '2. Staging Area (Index)', ne: '२. Staging Area / Index (तयारी क्षेत्र)' },
        explanation: {
          en: 'A temporary waiting area where you select which modified files should go into the next commit using git add.',
          ne: 'यो अस्थायी क्षेत्र हो जहाँ कुन-कुन परिवर्तनलाई अर्को सेभ (commit) मा समावेश गर्ने भनेर `git add` गरी छानिन्छ।',
        },
        command: 'git add .',
      },
      {
        heading: { en: '3. Local Repository (.git)', ne: '३. Local Repository (.git फोल्डर)' },
        explanation: {
          en: 'The hidden .git folder on your machine that permanently stores all commits, branches, and full history.',
          ne: 'प्रोजेक्टभित्र लुकेको `.git` फोल्डर जहाँ तपाईंका सबै Commit, Branch र पूरा इतिहास सुरक्षित रहन्छ।',
        },
        command: 'git commit -m "Initial commit"',
      },
      {
        heading: { en: '4. Remote Repository (GitHub)', ne: '४. Remote Repository (GitHub सर्भर)' },
        explanation: {
          en: 'The online server copy of your project used for backup, sharing, and downloading teammates’ updates via git push and git pull.',
          ne: 'GitHub जस्तो अनलाइन सर्भरमा राखिएको प्रोजेक्टको कपी, जहाँ `git push` ले कोड पठाउँछ र `git pull` ले नयाँ अपडेट ल्याउँछ।',
        },
        command: 'git push origin main',
      },
      {
        heading: { en: 'Standard Project Folder Structure', ne: 'प्रोजेक्ट फोल्डर भित्र के-के हुन्छ?' },
        explanation: {
          en: '.git/ holds history & config, src/ holds source code, README.md explains the project, and .gitignore lists files Git should skip (like node_modules/ or logs).',
          ne: '`.git/` मा इतिहास, `src/` मा मुख्य कोड, `README.md` मा प्रोजेक्टको जानकारी र `.gitignore` मा Git ले बेवास्ता गर्नुपर्ने फाइलहरूको सूची हुन्छ।',
        },
      },
    ],
    interviewTip: {
      en: 'Always remember the 3-step daily rhythm: Edit → git add → git commit → git push.',
      ne: 'दैनिक कोडिङको सुनौलो नियम सम्झनुहोस्: कोड लेख्नुहोस् → `git add` → `git commit` → `git push`।',
    },
  },
  {
    pageNumber: 3,
    imageUrl: '/assets/aistudio/IMG_2340_f86449b9.jpeg',
    title: {
      en: 'Git Installation & Configuration',
      ne: 'Git इन्स्टल र सेटअप गर्ने तरिका',
    },
    subtopic: {
      en: 'Install Git, Configure Name/Email, git init & git clone',
      ne: 'Windows/Mac/Linux मा Git राख्ने, नाम-इमेल सेट गर्ने र Repo सुरु गर्ने',
    },
    summary: {
      en: 'Before committing code, install Git, verify with git --version, and set your name & email using git config --global so every commit records who made the change.',
      ne: 'कोडिङ सुरु गर्नुअघि Git इन्स्टल गरी `git --version` ले जाँच्नुहोस्, त्यसपछि `git config --global` बाट आफ्नो नाम र इमेल सेट गर्नुहोस् ताकि हरेक सेभमा कसले परिवर्तन गर्यो भन्ने रेकर्ड रहोस्।',
    },
    points: [
      {
        heading: { en: 'Install Git (Windows / macOS / Linux)', ne: 'Git कसरी इन्स्टल गर्ने?' },
        explanation: {
          en: 'Windows: download installer from git-scm.com. macOS: run brew install git. Ubuntu/Debian Linux: run sudo apt update && sudo apt install git.',
          ne: 'Windows मा `git-scm.com` बाट सेटअप डाउनलोड गर्नुहोस्। macOS मा `brew install git` र Linux मा `sudo apt install git` चलाउनुहोस्।',
        },
        command: 'git --version',
      },
      {
        heading: { en: 'Set Your Identity (Name & Email)', ne: 'आफ्नो नाम र इमेल सेट गर्ने (Identity)' },
        explanation: {
          en: 'The --global flag applies your name, email, default editor (VS Code), and default branch (main) across all repositories on your computer.',
          ne: '`--global` प्रयोग गर्दा तपाईंको नाम, इमेल, एडिटर (VS Code) र मुख्य ब्रान्च (`main`) कम्प्युटरका सबै प्रोजेक्टका लागि एकैपटक सेट हुन्छ।',
        },
        command: 'git config --global user.name "Your Name"\ngit config --global user.email "you@example.com"\ngit config --global init.defaultBranch main',
      },
      {
        heading: { en: 'git init — Create a New Local Repo', ne: 'git init — नयाँ लोकल प्रोजेक्ट सुरु गर्ने' },
        explanation: {
          en: 'Initializes Git inside your current folder by creating a hidden .git/ directory to start tracking files.',
          ne: 'तपाईंको हालको फोल्डरमा लुकेको `.git/` फोल्डर बनाएर नयाँ Git Repository सुरु गर्छ।',
        },
        command: 'git init',
      },
      {
        heading: { en: 'git clone — Download an Existing Repo', ne: 'git clone — अनलाइन प्रोजेक्ट कम्प्युटरमा तान्ने' },
        explanation: {
          en: 'Copies an entire remote repository from GitHub onto your PC, including its history and remote link.',
          ne: 'GitHub मा भएको कुनै प्रोजेक्टलाई पूरा इतिहाससहित आफ्नो कम्प्युटरमा कपी (डाउनलोड) गर्छ।',
        },
        command: 'git clone https://github.com/username/sample.git',
      },
    ],
    interviewTip: {
      en: 'Use git config --list anytime to inspect your saved Git username, email, and settings.',
      ne: 'तपाईंको सेटिङ के छ भनेर हेर्न जुनसुकै बेला `git config --list` चलाउन सकिन्छ।',
    },
  },
  {
    pageNumber: 4,
    imageUrl: '/assets/aistudio/IMG_2341_26164288.jpeg',
    title: {
      en: 'Essential Daily Git Commands',
      ne: 'दैनिक प्रयोग हुने मुख्य Git कमान्डहरू',
    },
    subtopic: {
      en: 'status, add, commit, log, diff, show, rm, mv',
      ne: 'status, add, commit, log, diff, show, rm र mv को काम',
    },
    summary: {
      en: 'These 8 core CLI commands handle 90% of everyday coding work: checking changed files, staging, committing snapshots, viewing history, comparing line diffs, and moving or deleting files.',
      ne: 'दैनिक कोडिङको ९०% काम यिनै ८ वटा कमान्डले गर्छन्: कुन फाइल बदलियो हेर्ने, स्टेज गर्ने, सेभ गर्ने, इतिहास हेर्ने, फरक दाँज्ने र फाइल हटाउने वा सार्ने।',
    },
    points: [
      {
        heading: { en: 'git status — Check Repo State', ne: 'git status — हालको अवस्था हेर्ने' },
        explanation: {
          en: 'Shows which branch you are on and lists modified, staged (ready to commit), and untracked (brand new) files.',
          ne: 'तपाईं कुन ब्रान्चमा हुनुहुन्छ र कुन फाइलहरू Modified (बदलिएका), Staged (सेभ गर्न तयार) वा Untracked (नयाँ) छन् भनेर देखाउँछ।',
        },
        command: 'git status',
      },
      {
        heading: { en: 'git add — Stage Changes', ne: 'git add — सेभ गर्न फाइल छान्ने' },
        explanation: {
          en: 'Moves specific files (git add file.txt) or all modified files (git add .) into the Staging Area before committing.',
          ne: 'एउटा फाइल (`git add file.txt`) वा सबै परिवर्तन (`git add .`) लाई Commit गर्नको लागि Staging Area मा राख्छ।',
        },
        command: 'git add .',
      },
      {
        heading: { en: 'git commit — Save Snapshot', ne: 'git commit — मेसेजसहित स्थायी सेभ गर्ने' },
        explanation: {
          en: 'Records all staged changes permanently in your local repository with a clear message describing what changed.',
          ne: 'स्टेज गरिएका सबै परिवर्तनलाई स्पष्ट मेसेजसहित तपाईंको लोकल रिपोजिटरीमा स्थायी रूपमा सेभ गर्छ।',
        },
        command: 'git commit -m "feat: add student login page"',
      },
      {
        heading: { en: 'git log & git show — Inspect History', ne: 'git log र git show — पुरानो इतिहास हेर्ने' },
        explanation: {
          en: 'git log shows all past commits (newest first). Add --oneline for a compact list. git show <hash> displays exact details of one commit.',
          ne: '`git log` ले अहिलेसम्मका सबै Commit देखाउँछ (`--oneline` ले छोटकरीमा)। `git show <hash>` ले कुनै एउटा Commit को पूरा विवरण देखाउँछ।',
        },
        command: 'git log --oneline',
      },
      {
        heading: { en: 'git diff, git rm & git mv', ne: 'git diff (फरक हेर्ने), git rm (हटाउने) र git mv (नाम/ठाउँ बदल्ने)' },
        explanation: {
          en: 'git diff shows exact line-by-line edits before committing (use --staged for staged edits). git rm deletes a file and stages removal; git mv renames or moves a file.',
          ne: '`git diff` ले सेभ गर्नुअघि कुन लाइनमा के बदलियो देखाउँछ। `git rm` ले फाइल डिलिट गर्छ र `git mv` ले फाइलको नाम वा लोकेसन परिवर्तन गर्छ।',
        },
        command: 'git diff\ngit diff --staged\ngit mv oldname.txt newname.txt',
      },
    ],
    interviewTip: {
      en: 'Run git status and git diff before every commit so you never accidentally commit broken code or secret files.',
      ne: 'हरेक Commit अघि `git status` र `git diff` हेर्ने बानी बसाल्नुहोस् ताकि गल्तीले अनावश्यक वा पासवर्ड भएको फाइल सेभ नहोस्।',
    },
  },
  {
    pageNumber: 5,
    imageUrl: '/assets/aistudio/IMG_2342_f332a8e8.jpeg',
    title: {
      en: 'Git Branching',
      ne: 'Git Branching (छुट्टै शाखामा काम गर्ने तरिका)',
    },
    subtopic: {
      en: 'Safe parallel development with main, feature/*, bugfix/*, hotfix/*',
      ne: 'मुख्य कोड नबिगारी नयाँ फिचर वा बग फिक्स गर्ने ब्रान्च प्रणाली',
    },
    summary: {
      en: 'A branch is a lightweight movable pointer to a commit. Branches let you build new features or fix bugs safely without breaking the stable main branch.',
      ne: 'Branch भनेको प्रोजेक्टको छुट्टै विकास रेखा (शाखा) हो। यसले मुख्य `main` कोडलाई नबिगारी नयाँ फिचर बनाउन, बग फिक्स गर्न वा प्रयोग (experiment) गर्न मद्दत गर्छ।',
    },
    points: [
      {
        heading: { en: 'Why Use Branches?', ne: 'Branch किन प्रयोग गर्ने?' },
        explanation: {
          en: 'Keeps the main branch stable and production-ready, lets multiple developers build features in parallel, and makes testing and code review clean.',
          ne: '`main` ब्रान्च सधैँ सुरक्षित र चल्ने अवस्थामा रहन्छ, धेरै जनाले एकैपटक अलग-अलग फिचरमा काम गर्न सक्छन् र कोड चेक (Review) गर्न सजिलो हुन्छ।',
        },
      },
      {
        heading: { en: 'Creating & Switching Branches', ne: 'नयाँ ब्रान्च बनाउने र अर्को ब्रान्चमा जाने' },
        explanation: {
          en: 'Use git branch <name> to create, git switch <name> (modern & clear) or git checkout <name> (older) to switch, or git switch -c <name> to create and switch together.',
          ne: '`git branch <name>` ले नयाँ ब्रान्च बनाउँछ। `git switch <name>` (नयाँ र सजिलो) वा `git checkout <name>` ले अर्को ब्रान्चमा जान्छ।',
        },
        command: 'git branch feature/login\ngit switch feature/login\ngit branch --show-current',
      },
      {
        heading: { en: 'Deleting & Renaming Branches', ne: 'ब्रान्च डिलिट गर्ने र नाम बदल्ने' },
        explanation: {
          en: 'Use git branch -d <name> for safe delete (only if already merged), -D to force delete even if unmerged, and -m old new to rename.',
          ne: 'मर्ज भइसकेको ब्रान्च सुरक्षित रूपमा हटाउन `-d`, मर्ज नभएको जबरजस्ती हटाउन `-D` र नाम बदल्न `-m` प्रयोग गरिन्छ।',
        },
        command: 'git branch -d feature/ui\ngit branch -m old-name new-name',
      },
    ],
    table: {
      title: { en: 'Common Branch Naming Conventions', ne: 'प्रायः प्रयोग हुने ब्रान्चका नाम र काम' },
      headers: [
        { en: 'Branch Pattern', ne: 'ब्रान्चको नाम' },
        { en: 'Purpose', ne: 'यसको काम के हो?' },
      ],
      rows: [
        [{ en: 'main (or master)', ne: 'main (वा master)' }, { en: 'Stable, production-ready live code', ne: 'सुरक्षित र लाइभ चल्ने मुख्य कोड' }],
        [{ en: 'feature/*', ne: 'feature/*' }, { en: 'Build a brand new feature (e.g. feature/login)', ne: 'नयाँ फिचर बनाउन (जस्तै feature/login)' }],
        [{ en: 'bugfix/*', ne: 'bugfix/*' }, { en: 'Fix a non-urgent bug during development', ne: 'सामान्य बग वा त्रुटि सच्याउन' }],
        [{ en: 'release/*', ne: 'release/*' }, { en: 'Prepare a new version for release', ne: 'नयाँ भर्सन रिलिजको तयारी गर्न' }],
        [{ en: 'hotfix/*', ne: 'hotfix/*' }, { en: 'Urgent emergency fix on live production', ne: 'लाइभ एपमा आएको आपत्कालीन समस्या तुरुन्त सुधार्न' }],
      ],
    },
    interviewTip: {
      en: 'git switch is newer and ONLY switches branches; git checkout is older and can switch branches, commits, or restore files.',
      ne: '`git switch` नयाँ कमान्ड हो जुन केवल ब्रान्च बदल्न प्रयोग हुन्छ; `git checkout` पुरानो हो जसले ब्रान्च, कमिट र फाइल सबैमा काम गर्छ।',
    },
  },
  {
    pageNumber: 6,
    imageUrl: '/assets/aistudio/IMG_2343_fd06f858.jpeg',
    title: {
      en: 'Git Merge & Merge Conflicts',
      ne: 'Git Merge र Merge Conflict समाधान',
    },
    subtopic: {
      en: 'Fast-forward vs Three-way Merge & Resolving Conflict Markers',
      ne: 'दुई ब्रान्च जोड्ने तरिका र कोड जुधेमा कसरी मिलाउने',
    },
    summary: {
      en: 'Merging combines work from a feature branch into main. If both branches edited the exact same lines of a file, Git pauses and asks you to manually resolve the Merge Conflict.',
      ne: 'Merge ले एउटा ब्रान्चमा बनाएको कोड अर्को ब्रान्च (जस्तै `main`) मा जोड्छ। यदि दुवै ब्रान्चले एउटै फाइलको उही लाइन बदलेका छन् भने Merge Conflict आउँछ, जसलाई म्यानुअली मिलाएर Commit गर्नुपर्छ।',
    },
    points: [
      {
        heading: { en: '1. Fast-Forward Merge', ne: '१. Fast-Forward Merge (सिधा मर्ज)' },
        explanation: {
          en: 'Happens when main has no new commits since you branched off. Git simply slides the main pointer forward with no extra merge commit.',
          ne: 'जब `main` ब्रान्चमा अरू कुनै नयाँ परिवर्तन भएको हुँदैन, Git ले अतिरिक्त कमिट नबनाई सिधै प्वाइन्टर अगाडि सार्छ।',
        },
        command: 'git switch main\ngit merge feature/login',
      },
      {
        heading: { en: '2. Three-Way (Regular) Merge', ne: '२. Three-Way Merge (नियमित मर्ज)' },
        explanation: {
          en: 'Used when BOTH branches have new independent commits. Git creates a new Merge Commit (M) that combines both parents.',
          ne: 'जब दुवै ब्रान्चमा अलग-अलग नयाँ परिवर्तन भइसकेका हुन्छन्, Git ले दुवैलाई जोड्ने एउटा नयाँ Merge Commit बनाउँछ।',
        },
        command: 'git merge --no-ff feature/login',
      },
      {
        heading: { en: 'How to Resolve a Merge Conflict (4 Steps)', ne: 'Merge Conflict कसरी समाधान गर्ने? (४ चरण)' },
        explanation: {
          en: '1) Run git status and open the conflicted file. 2) Look at <<<<<<< HEAD (current branch), =======, and >>>>>>> feature (incoming branch) and keep the correct code. 3) Delete the conflict markers. 4) Run git add <file> and git commit.',
          ne: '१) `git status` हेरी जुधेको फाइल खोल्नुहोस्। २) `<<<<<<< HEAD` (हालको ब्रान्च) र `>>>>>>> feature` (अर्को ब्रान्च) बीचबाट सही कोड छान्नुहोस्। ३) `<<<<<<<`, `=======`, `>>>>>>>` चिन्हहरू हटाउनुहोस्। ४) `git add <file>` र `git commit` चलाउनुहोस्।',
        },
        command: 'git status\ngit add app.java\ngit commit\n# Or cancel merge:\ngit merge --abort',
      },
    ],
    interviewTip: {
      en: 'Need to back out of a messy merge? Run git merge --abort to return safely to your pre-merge state.',
      ne: 'मर्ज गर्दा धेरै अलमल भयो भने `git merge --abort` चलाएर तुरुन्तै पुरानो सुरक्षित अवस्थामा फर्किन सकिन्छ।',
    },
  },
  {
    pageNumber: 7,
    imageUrl: '/assets/aistudio/IMG_2344_8db9cf44.jpeg',
    title: {
      en: 'Remote Repositories (GitHub, Push, Pull & Fetch)',
      ne: 'Remote Repository (GitHub मा Push, Pull र Fetch)',
    },
    subtopic: {
      en: 'Connecting local Git to GitHub with origin, push, pull & fetch',
      ne: 'कम्प्युटरको कोडलाई GitHub सँग जोड्ने र सिंक गर्ने कमान्डहरू',
    },
    summary: {
      en: 'A remote repository is your project hosted on a server like GitHub (commonly named "origin"). Use git push to upload commits, git fetch to safely download updates without merging, and git pull to fetch + merge immediately.',
      ne: 'Remote Repository भनेको GitHub जस्तो सर्भरमा राखिएको प्रोजेक्ट हो (सामान्यतया यसको नाम `origin` हुन्छ)। `git push` ले कोड पठाउँछ, `git fetch` ले मर्ज नगरी अपडेट मात्र तान्छ र `git pull` ले तानेर सिधै मर्ज गर्छ।',
    },
    points: [
      {
        heading: { en: 'git remote — Manage Connections', ne: 'git remote — GitHub लिङ्क व्यवस्थापन' },
        explanation: {
          en: 'Connects your local repository to a GitHub URL, lists remotes (-v), inspects details (show origin), or removes a remote link.',
          ne: 'तपाईंको कम्प्युटरको रिपोजिटरीलाई GitHub को URL सँग जोड्न, हेर्न (`-v`) वा हटाउन प्रयोग हुन्छ।',
        },
        command: 'git remote -v\ngit remote add origin https://github.com/user/repo.git',
      },
      {
        heading: { en: 'git push — Upload Local Commits', ne: 'git push — आफ्नो कोड GitHub मा पठाउने' },
        explanation: {
          en: 'Sends your committed local changes to the remote branch on GitHub so teammates or CI/CD can access them.',
          ne: 'तपाईंको कम्प्युटरमा Commit भइसकेको कोडलाई GitHub सर्भरमा अपलोड गर्छ।',
        },
        command: 'git push origin main',
      },
      {
        heading: { en: 'git fetch vs git pull', ne: 'git fetch र git pull बीचको मुख्य फरक' },
        explanation: {
          en: 'git fetch only downloads remote commits so you can review them (git log origin/main) without changing your working files. git pull = git fetch + git merge, updating your code immediately.',
          ne: '`git fetch` ले अनलाइन अपडेट डाउनलोड मात्र गर्छ तर तपाईंको फाइल बदल्दैन (पहिले हेर्न मिल्छ)। `git pull` भनेको `fetch + merge` हो—यसले सिधै तपाईंको कोडमा अपडेट मिलाइदिन्छ।',
        },
        command: 'git fetch origin\ngit pull origin main',
      },
    ],
    table: {
      title: { en: 'git pull vs git fetch', ne: 'git pull र git fetch तुलना' },
      headers: [
        { en: 'Feature', ne: 'विशेषता' },
        { en: 'git pull', ne: 'git pull' },
        { en: 'git fetch', ne: 'git fetch' },
      ],
      rows: [
        [
          { en: 'What it does', ne: 'के गर्छ?' },
          { en: 'Downloads + merges changes', ne: 'अपडेट तान्छ र सिधै मर्ज गर्छ' },
          { en: 'Only downloads changes', ne: 'अपडेट डाउनलोड मात्र गर्छ' },
        ],
        [
          { en: 'Modifies local code?', ne: 'लोकल कोड बदल्छ?' },
          { en: 'Yes (updates current branch)', ne: 'हो, हालको ब्रान्च अपडेट गर्छ' },
          { en: 'No (safe for inspection)', ne: 'बदल्दैन (हेर्नको लागि सुरक्षित)' },
        ],
        [
          { en: 'Best Use Case', ne: 'कहिले प्रयोग गर्ने?' },
          { en: 'Quick sync with latest code', ne: 'तुरुन्तै नयाँ कोड मिलाउन' },
          { en: 'Review teammates’ changes before merging', ne: 'मर्ज गर्नुअघि अरूको परिवर्तन जाँच्न' },
        ],
      ],
    },
    interviewTip: {
      en: 'Default remote name is "origin". Use git fetch when you want safety; git pull when you want quick sync.',
      ne: 'डिफल्ट रिमोटको नाम सधैँ `origin` हुन्छ। सुरक्षित तरिकाले पहिले परिवर्तन हेर्न `git fetch` र छिटो सिंक गर्न `git pull` प्रयोग गर्नुहोस्।',
    },
  },
  {
    pageNumber: 8,
    imageUrl: '/assets/aistudio/IMG_2345_ededb177.jpeg',
    title: {
      en: 'GitHub Collaboration (Fork, PR, Issues & Code Review)',
      ne: 'GitHub मा टिमवर्क (Fork, Pull Request, Issues र Code Review)',
    },
    subtopic: {
      en: 'How real software teams & open-source contributors work together',
      ne: 'सफ्टवेयर टिम र ओपन-सोर्स प्रोजेक्टमा कसरी सँगै काम गरिन्छ?',
    },
    summary: {
      en: 'GitHub makes team coding safe and organized through Forks (personal copies), Pull Requests (proposing changes), Code Review (checking code quality), Issues (tracking bugs/tasks), and Collaborators.',
      ne: 'GitHub मा टिमवर्क गर्न Fork (आफ्नो कपी), Pull Request (परिवर्तन पठाउने प्रस्ताव), Code Review (कोडको गुणस्तर जाँच), Issues (बग/कामको ट्र्याकिङ) र Collaborators सुविधा प्रयोग हुन्छन्।',
    },
    points: [
      {
        heading: { en: 'Forking a Repository', ne: 'Fork के हो?' },
        explanation: {
          en: 'Creates your own copy of someone else’s repository inside your GitHub account so you can experiment freely without affecting the original repo.',
          ne: 'अरू कसैको GitHub प्रोजेक्टलाई आफ्नो अकाउन्टमा छुट्टै कपी बनाउने प्रक्रियालाई Fork भनिन्छ। यसले मूल प्रोजेक्टलाई असर नगरी काम गर्न दिन्छ।',
        },
      },
      {
        heading: { en: 'Pull Request (PR) & Code Review', ne: 'Pull Request (PR) र Code Review के हो?' },
        explanation: {
          en: 'A PR proposes merging your branch/fork into the main repository. Teammates inspect every line during Code Review, leave suggestions, and approve before merging.',
          ne: 'आफूले बनाएको कोड मुख्य प्रोजेक्टमा जोडिदिन अनुरोध पठाउनुलाई Pull Request (PR) भनिन्छ। मर्ज गर्नुअघि टिमका सदस्यहरूले कोडमा गल्ती छ कि छैन भनेर जाँच्ने कामलाई Code Review भनिन्छ।',
        },
      },
      {
        heading: { en: 'GitHub Issues & Collaborators', ne: 'GitHub Issues र Collaborators' },
        explanation: {
          en: 'Issues track bugs, feature ideas, and tasks with labels (bug, enhancement, high priority). Collaborators are invited team members with direct push access.',
          ne: 'Issues मा सफ्टवेयरका बग, नयाँ फिचरका माग र कामको सूची लेबलसहित राखिन्छ। Collaborators भनेका सिधै रिपोजिटरीमा काम गर्न अनुमति पाएका टिम सदस्य हुन्।',
        },
      },
      {
        heading: { en: '7-Step Open-Source Contribution Flow', ne: 'ओपन-सोर्स प्रोजेक्टमा योगदान गर्ने ७ चरण' },
        explanation: {
          en: '1) Fork repo → 2) Clone fork locally → 3) Create feature branch → 4) Make changes & commit → 5) Push to your fork → 6) Open Pull Request → 7) Maintainer reviews & merges.',
          ne: '१) Fork गर्ने → २) कम्प्युटरमा Clone गर्ने → ३) नयाँ Branch बनाउने → ४) कोड परिवर्तन गरी Commit गर्ने → ५) आफ्नो Fork मा Push गर्ने → ६) Pull Request खोल्ने → ७) Maintainer ले जाँचेर Merge गर्ने।',
        },
      },
    ],
    interviewTip: {
      en: 'Maintainer = person who reviews & merges PRs; Collaborator = invited user with direct repo access.',
      ne: 'Maintainer भन्नाले PR जाँचेर मर्ज गर्ने मुख्य व्यक्ति र Collaborator भन्नाले रिपोमा सिधै पहुँच पाएको सदस्य बुझिन्छ।',
    },
  },
  {
    pageNumber: 9,
    imageUrl: '/assets/aistudio/IMG_2346_c3ce2f02.jpeg',
    title: {
      en: 'Deep Dive: Clone, Push, Pull & Fetch Workflow',
      ne: 'Clone, Push, Pull र Fetch को पूर्ण अभ्यास चक्र',
    },
    subtopic: {
      en: 'End-to-end daily GitHub sync cycle on your PC',
      ne: 'GitHub बाट प्रोजेक्ट ल्याउने, एडिट गर्ने र फेरि पठाउने पूरा प्रक्रिया',
    },
    summary: {
      en: 'Master the 4-command remote loop: clone once to copy a GitHub project to your computer, edit & commit locally, push to share your work, and pull whenever teammates update the project.',
      ne: 'दैनिक अनलाइन सिंकको ४-कमान्ड चक्र: सुरुमा एकपटक `git clone` बाट प्रोजेक्ट ल्याउनुहोस्, कम्प्युटरमा एडिट र `commit` गर्नुहोस्, सेयर गर्न `git push` गर्नुहोस् र नयाँ अपडेट पाउन `git pull` गर्नुहोस्।',
    },
    points: [
      {
        heading: { en: 'Step 1: git clone <url>', ne: 'चरण १: git clone <url> (कपी ल्याउने)' },
        explanation: {
          en: 'Downloads the remote repo onto your PC and automatically configures "origin" as the remote address.',
          ne: 'GitHub बाट प्रोजेक्ट कम्प्युटरमा ल्याउँछ र `origin` लिङ्क आफै सेट गरिदिन्छ।',
        },
        command: 'git clone https://github.com/user/project.git',
      },
      {
        heading: { en: 'Step 2 & 3: Edit, Commit & git push', ne: 'चरण २ र ३: एडिट, Commit र git push' },
        explanation: {
          en: 'After saving commits locally, run git push origin <branch> to publish your commits to GitHub.',
          ne: 'कम्प्युटरमा परिवर्तन Commit गरिसकेपछि `git push origin main` चलाएर GitHub मा पठाउनुहोस्।',
        },
        command: 'git add .\ngit commit -m "fix: resolve button bug"\ngit push origin main',
      },
      {
        heading: { en: 'Step 4: git pull or git fetch', ne: 'चरण ४: git pull वा git fetch (नयाँ अपडेट लिने)' },
        explanation: {
          en: 'Use git pull origin main to immediately bring teammates’ changes into your branch, or git fetch origin to inspect first.',
          ne: 'टिमले गरेको नयाँ काम आफ्नो कम्प्युटरमा मिलाउन `git pull origin main` वा पहिले हेर्न मात्र `git fetch origin` चलाउनुहोस्।',
        },
        command: 'git pull origin main\ngit fetch origin',
      },
    ],
    interviewTip: {
      en: 'Always pull before pushing on a shared branch to avoid rejected pushes and reduce merge conflicts.',
      ne: 'टिमसँग एउटै ब्रान्चमा काम गर्दा `push` गर्नुअघि सधैँ `git pull` गर्नुहोस्, जसले गर्दा Conflict कम हुन्छ।',
    },
  },
  {
    pageNumber: 10,
    imageUrl: '/assets/aistudio/IMG_2347_71298638.jpeg',
    title: {
      en: 'Undoing Changes: Reset, Revert & Restore',
      ne: 'गल्ती सच्याउने तरिका: Reset, Revert र Restore',
    },
    subtopic: {
      en: 'Safely undo file edits, unstage files, or roll back commits',
      ne: 'बिग्रिएको फाइल वा गलत Commit कसरी सुरक्षित रूपमा फिर्ता गर्ने?',
    },
    summary: {
      en: 'Git gives 3 distinct undo tools: git restore discards uncommitted file edits, git reset rewinds local commit history (--soft, --mixed, --hard), and git revert safely creates a new commit that cancels an old pushed commit without rewriting shared history.',
      ne: 'Git मा गल्ती सच्याउने ३ छुट्टाछुट्टै कमान्ड छन्: `git restore` ले सेभ नभएको फाइल पुरानो बनाउँछ, `git reset` ले लोकल इतिहास पछाडि सार्छ, र `git revert` ले पुरानो इतिहास नबिगारी नयाँ कमिट बनाएर गल्ती उल्ट्याउँछ।',
    },
    points: [
      {
        heading: { en: 'git restore — Undo File Changes (Safe)', ne: 'git restore — फाइलको परिवर्तन हटाउने' },
        explanation: {
          en: 'Discards unsaved edits in your working folder (git restore <file>) or unstages a file (git restore --staged <file>) without touching commit history.',
          ne: 'Commit नभएको फाइलको गल्ती हटाउन `git restore <file>` र Staging बाट हटाउन `git restore --staged <file>` प्रयोग हुन्छ।',
        },
        command: 'git restore app.tsx\ngit restore --staged app.tsx',
      },
      {
        heading: { en: 'git reset — Rewind Local Branch (3 Modes)', ne: 'git reset — लोकल Commit पछाडि सार्ने (३ मोड)' },
        explanation: {
          en: '--soft moves HEAD back but keeps edits staged. --mixed (default) keeps edits in working dir (unstaged). --hard moves HEAD back AND permanently deletes uncommitted edits!',
          ne: '`--soft` ले Commit मात्र उल्ट्याउँछ (कोड सुरक्षित रहन्छ), `--mixed` ले अनस्टेज गर्छ (कोड रहन्छ), तर `--hard` ले Commit र फाइलका परिवर्तन दुवै सधैँका लागि मेटाउँछ (सावधानी अपनाउनुहोस्)।',
        },
        command: 'git reset --soft HEAD~1\ngit reset --mixed HEAD~1\ngit reset --hard HEAD~1',
      },
      {
        heading: { en: 'git revert — Safe Undo for Shared Repos', ne: 'git revert — पुश भइसकेको Commit सुरक्षित रूपमा उल्ट्याउने' },
        explanation: {
          en: 'Creates a brand-new commit that reverses a buggy commit while keeping full team history intact. Always prefer revert on shared branches like main.',
          ne: 'GitHub मा पुश भइसकेको गलत Commit लाई मेटाउनुको सट्टा उल्ट्याउने नयाँ Commit बनाउँछ। टिमको `main` ब्रान्चमा सधैँ `git revert` प्रयोग गर्नुपर्छ।',
        },
        command: 'git revert <commit-hash>',
      },
    ],
    table: {
      title: { en: 'reset vs revert vs restore', ne: 'reset, revert र restore बीच भिन्नता' },
      headers: [
        { en: 'Feature', ne: 'विशेषता' },
        { en: 'git reset', ne: 'git reset' },
        { en: 'git revert', ne: 'git revert' },
        { en: 'git restore', ne: 'git restore' },
      ],
      rows: [
        [
          { en: 'Changes history?', ne: 'इतिहास बदल्छ?' },
          { en: 'Yes (rewrites local)', ne: 'हो (लोकल इतिहास बदल्छ)' },
          { en: 'No (safe for teams)', ne: 'बदल्दैन (टिमका लागि सुरक्षित)' },
          { en: 'No', ne: 'बदल्दैन' },
        ],
        [
          { en: 'Creates new commit?', ne: 'नयाँ Commit बनाउँछ?' },
          { en: 'No', ne: 'बनाउँदैन' },
          { en: 'Yes (undo commit)', ne: 'हो (उल्ट्याउने Commit बनाउँछ)' },
          { en: 'No', ne: 'बनाउँदैन' },
        ],
        [
          { en: 'Main Use', ne: 'मुख्य प्रयोग' },
          { en: 'Undo local unpushed commits', ne: 'पुश नभएको लोकल Commit पछाडि सार्न' },
          { en: 'Undo already pushed commits', ne: 'GitHub मा पुश भइसकेको गल्ती सुधार्न' },
          { en: 'Discard or unstage file edits', ne: 'फाइलको एडिट वा स्टेजिङ हटाउन' },
        ],
      ],
    },
    interviewTip: {
      en: 'HEAD~1 means 1 commit ago, HEAD~2 means 2 commits ago. Use git reset --soft HEAD~1 for safest local undo and git revert for pushed commits.',
      ne: '`HEAD~1` भनेको १ स्टेप अगाडिको कमिट हो। पुश नगरेको भए `git reset --soft HEAD~1` र पुश गरिसकेको भए सधैँ `git revert` प्रयोग गर्नुहोस्।',
    },
  },
  {
    pageNumber: 11,
    imageUrl: '/assets/aistudio/IMG_2348_795e33f8.jpeg',
    title: {
      en: 'Advanced Git: Stash, Rebase, Cherry-pick & Tags',
      ne: 'एडभान्स Git: Stash, Rebase, Cherry-pick र Tags',
    },
    subtopic: {
      en: 'Pro developer tools for clean history and version releases',
      ne: 'प्रोफेसनल डेभलपरले प्रयोग गर्ने ४ शक्तिशाली Git टूलहरू',
    },
    summary: {
      en: 'Learn how pros handle half-finished work (git stash), keep a straight linear history (git rebase), copy a single fix between branches (git cherry-pick), and mark official releases like v1.0 (git tag).',
      ne: 'अधुरो काम अस्थायी रूपमा लुकाउन (`git stash`), सिधा सफा इतिहास बनाउन (`git rebase`), अर्को ब्रान्चको एउटै कमिट तान्न (`git cherry-pick`) र भर्सन रिलिज चिन्ह लगाउन (`git tag`) यिनीहरू प्रयोग हुन्छन्।',
    },
    points: [
      {
        heading: { en: 'git stash — Temporary Shelf', ne: 'git stash — अधुरो काम अस्थायी रूपमा थन्क्याउने' },
        explanation: {
          en: 'Temporarily saves uncommitted edits without committing so you can switch branches cleanly. Restore later with git stash pop (applies & removes) or git stash apply (keeps copy).',
          ne: 'Commit नगरीकन अधुरो काम अस्थायी रूपमा सुरक्षित राख्न `git stash` प्रयोग हुन्छ। पछि `git stash pop` बाट फेरि ल्याउन सकिन्छ।',
        },
        command: 'git stash\ngit stash list\ngit stash pop',
      },
      {
        heading: { en: 'git rebase — Clean Linear History', ne: 'git rebase — सिधा र सफा इतिहास बनाउने' },
        explanation: {
          en: 'Replays your feature branch commits cleanly on top of the latest main branch instead of creating a merge commit. Avoid rebasing shared public branches.',
          ne: 'अर्को ब्रान्चको माथि आफ्नो कमिटहरू सिधा लाइनमा राख्छ। यसले इतिहास सफा बनाउँछ तर साझा (shared) ब्रान्चमा सावधानीपूर्वक प्रयोग गर्नुपर्छ।',
        },
        command: 'git rebase main\ngit rebase --abort',
      },
      {
        heading: { en: 'git cherry-pick — Pick One Specific Commit', ne: 'git cherry-pick — एउटै खास Commit मात्र तान्ने' },
        explanation: {
          en: 'Copies a single commit by its hash from another branch into your current branch without merging everything else.',
          ne: 'अर्को ब्रान्चको पूरा कोड नलिई केवल एउटा खास बग-फिक्स Commit मात्र हालको ब्रान्चमा कपी गर्छ।',
        },
        command: 'git cherry-pick <commit-hash>',
      },
      {
        heading: { en: 'git tag — Mark Software Releases', ne: 'git tag — सफ्टवेयर भर्सन (v1.0, v2.0) चिन्ह लगाउने' },
        explanation: {
          en: 'Marks important release commits. Lightweight tag = simple name (git tag v1.0). Annotated tag = stores author, date & message (git tag -a v1.0 -m "Release").',
          ne: 'सफ्टवेयरको रिलिज भर्सन (`v1.0`, `v2.0`) चिन्ह लगाउन प्रयोग हुन्छ। Annotated tag (`-a`) मा लेखक, मिति र मेसेज पनि सुरक्षित रहन्छ।',
        },
        command: 'git tag -a v1.0 -m "First release"\ngit push origin v1.0',
      },
    ],
    interviewTip: {
      en: 'Difference between stash apply and stash pop: apply restores and keeps the stash in the list; pop restores and deletes it from the stash list.',
      ne: '`stash apply` ले काम फिर्ता ल्याउँछ र लिस्टमा कपी पनि राख्छ; `stash pop` ले फिर्ता ल्याएर लिस्टबाट हटाउँछ।',
    },
  },
  {
    pageNumber: 12,
    imageUrl: '/assets/aistudio/IMG_2349_7efdf521.jpeg',
    title: {
      en: 'GitHub Features & Best Practices',
      ne: 'GitHub का मुख्य सुविधाहरू र उत्कृष्ट अभ्यासहरू',
    },
    subtopic: {
      en: 'Actions CI/CD, Pages, Projects, Wiki, README.md & Clean Habits',
      ne: 'Actions (Auto Build/Deploy), Pages, Projects, README र राम्रो बानी',
    },
    summary: {
      en: 'GitHub is far more than storage: automate builds & APK/EXE deploys with GitHub Actions, host free websites with GitHub Pages, organize tasks on Projects Kanban boards, and document your project cleanly in README.md.',
      ne: 'GitHub केवल कोड राख्ने ठाउँ मात्र होइन—यसमा GitHub Actions बाट अटोमेटिक Build/Deploy, GitHub Pages बाट फ्री वेबसाइट होस्टिङ, Projects बाट कामको बोर्ड र README.md बाट डकुमेन्टेसन गर्न सकिन्छ।',
    },
    points: [
      {
        heading: { en: 'GitHub Actions (CI/CD Automation)', ne: 'GitHub Actions (अटोमेटिक Build र Deploy)' },
        explanation: {
          en: 'Built-in automation that automatically runs tests, builds your app (like APK/EXE/Web), and deploys whenever you push or open a PR.',
          ne: 'तपाईंले कोड Push गर्नासाथ आफैँ टेस्ट गर्ने, एप (APK/EXE/Web) बिल्ड गर्ने र लाइभ Deploy गर्ने अटोमेटिक प्रणाली हो।',
        },
      },
      {
        heading: { en: 'GitHub Pages & Projects Board', ne: 'GitHub Pages (फ्री वेबसाइट) र Projects बोर्ड' },
        explanation: {
          en: 'GitHub Pages hosts static HTML/CSS/JS websites for free directly from a repo. GitHub Projects organizes tasks into To Do → In Progress → Done columns.',
          ne: 'GitHub Pages बाट HTML/CSS/JS वेबसाइट नि:शुल्क अनलाइन चलाउन मिल्छ। GitHub Projects ले कामलाई To Do, In Progress र Done मा व्यवस्थित गर्छ।',
        },
      },
      {
        heading: { en: 'Essential README.md Sections', ne: 'राम्रो README.md मा के-के लेख्ने?' },
        explanation: {
          en: 'Include: 1) Project name & description, 2) Tech stack, 3) Installation steps, 4) How to run, 5) Screenshots/demo, and 6) License (e.g., MIT).',
          ne: 'प्रोजेक्टको नाम र परिचय, प्रयोग भएका प्रविधि (Tech stack), इन्स्टल गर्ने तरिका, चलाउने कमान्ड, स्क्रिनसट र लाइसन्स स्पष्ट लेख्नुपर्छ।',
        },
      },
      {
        heading: { en: 'Top 6 Best Practices', ne: 'सफल डेभलपरका ६ सुनौला नियम' },
        explanation: {
          en: 'Write clear commit messages (feat:, fix:, docs:), keep commits small, use .gitignore for node_modules & secrets, follow main/feature branching, review PRs, and keep folders tidy.',
          ne: 'स्पष्ट Commit मेसेज लेख्नुहोस् (`feat:`, `fix:`), सानो-सानो Commit गर्नुहोस्, `.gitignore` प्रयोग गर्नुहोस्, ब्रान्च नियम पालना गर्नुहोस् र PR बाट कोड चेक गर्नुहोस्।',
        },
      },
    ],
    table: {
      title: { en: 'Main GitHub Features Overview', ne: 'GitHub का मुख्य सुविधा र तिनको काम' },
      headers: [
        { en: 'GitHub Feature', ne: 'GitHub सुविधा' },
        { en: 'What It Does', ne: 'यसको काम के हो?' },
      ],
      rows: [
        [{ en: 'Repositories', ne: 'Repositories' }, { en: 'Store & version-control code (Public / Private)', ne: 'कोड सुरक्षित राख्ने (Public वा Private)' }],
        [{ en: 'Pull Requests (PR)', ne: 'Pull Requests (PR)' }, { en: 'Propose, review & merge code changes', ne: 'कोड परिवर्तन प्रस्ताव गर्ने र मर्ज गर्ने' }],
        [{ en: 'Issues', ne: 'Issues' }, { en: 'Track bugs, tasks & feature requests', ne: 'बग, काम र नयाँ फिचर ट्र्याक गर्ने' }],
        [{ en: 'Actions (CI/CD)', ne: 'Actions (CI/CD)' }, { en: 'Automate build, test & deployment', ne: 'अटोमेटिक बिल्ड, टेस्ट र डिप्लोय गर्ने' }],
        [{ en: 'Projects', ne: 'Projects' }, { en: 'Kanban board (To-Do, In Progress, Done)', ne: 'काम योजना बनाउने बोर्ड' }],
        [{ en: 'Wiki & Pages', ne: 'Wiki र Pages' }, { en: 'Write docs & host free static websites', ne: 'डकुमेन्टेसन लेख्ने र फ्री वेबसाइट होस्ट गर्ने' }],
      ],
    },
    interviewTip: {
      en: 'README.md is the front door of your repository—recruiters and teammates read it first!',
      ne: 'README.md तपाईंको प्रोजेक्टको परिचयपत्र हो—अन्तर्वार्ताकार र टिमले सबैभन्दा पहिले यही हेर्छन्।',
    },
  },
  {
    pageNumber: 13,
    imageUrl: '/assets/aistudio/IMG_2350_8413e47f.jpeg',
    title: {
      en: 'Interview Questions & Answers (Part 1)',
      ne: 'अन्तर्वार्ता प्रश्न र उत्तर (भाग १)',
    },
    subtopic: {
      en: 'Q1–Q9: Git, GitHub, Repo, Local vs Remote, Branch, PR, Merge vs Rebase, Tags',
      ne: 'प्रायः सोधिने ९ मुख्य प्रश्नहरू र तिनका सटीक उत्तर',
    },
    summary: {
      en: 'Quick revision of the 9 most frequently asked Git & GitHub interview questions including HEAD, origin, Merge vs Rebase, and Local vs Remote repositories.',
      ne: 'जागिर वा परीक्षाको अन्तर्वार्तामा सबैभन्दा धेरै सोधिने ९ मुख्य प्रश्नहरू (`HEAD`, `origin`, `Merge vs Rebase`, `Local vs Remote`, `Branch`, `PR`, `Tags`) को सजिलो पुनरावलोकन।',
    },
    points: [
      {
        heading: { en: 'Merge vs Rebase', ne: 'Merge र Rebase बीचको फरक' },
        explanation: {
          en: 'Merge combines two branches and keeps full branching history with a merge commit (safe & simple). Rebase moves commits on top of another branch for a clean linear history.',
          ne: 'Merge ले दुवै ब्रान्च जोड्छ र पूरा इतिहास सुरक्षित राख्छ (सरल र सुरक्षित)। Rebase ले कमिटलाई अर्को ब्रान्चमाथि सारेर सिधा लाइनको इतिहास बनाउँछ।',
        },
      },
      {
        heading: { en: 'HEAD & origin Explained', ne: 'HEAD र origin भन्नाले के बुझिन्छ?' },
        explanation: {
          en: 'HEAD is a pointer to your current commit/branch. origin is the default nickname for the remote GitHub repository you cloned or linked.',
          ne: '`HEAD` ले तपाईं अहिले कुन ब्रान्च वा कमिटमा हुनुहुन्छ भन्ने देखाउँछ। `origin` तपाईंको रिमोट GitHub रिपोजिटरीको डिफल्ट नाम हो।',
        },
      },
      {
        heading: { en: 'Lightweight vs Annotated Tags', ne: 'Lightweight र Annotated Tag बीच फरक' },
        explanation: {
          en: 'Lightweight tag is just a simple label pointing to a commit. Annotated tag stores full metadata (author name, date, and release message).',
          ne: 'Lightweight tag एउटा साधारण नाम मात्र हो, तर Annotated tag मा लेखकको नाम, मिति र रिलिज मेसेज पनि सुरक्षित रहन्छ।',
        },
      },
    ],
    interviewTip: {
      en: 'Check the Interview Q&A tab in this studio to test yourself on all 20 questions with instant Nepali + English answers!',
      ne: 'यी सबै २० वटा प्रश्न-उत्तर अभ्यास गर्न माथिको "अन्तर्वार्ता Q&A" ट्याब खोल्नुहोस्।',
    },
  },
  {
    pageNumber: 14,
    imageUrl: '/assets/aistudio/IMG_2351_98f352e6.jpeg',
    title: {
      en: 'Interview Questions & Answers (Part 2)',
      ne: 'अन्तर्वार्ता प्रश्न र उत्तर (भाग २)',
    },
    subtopic: {
      en: 'Q10–Q16: git status, Staging, Conflicts, .gitignore vs .gitattributes, Good Commits & Fork',
      ne: 'git status, Staging, .gitignore vs .gitattributes र राम्रो Commit मेसेज',
    },
    summary: {
      en: 'Covers practical day-to-day interview scenarios: reading git status, writing conventional commit messages (feat:, fix:, docs:), comparing .gitignore vs .gitattributes, and open-source PR steps.',
      ne: 'प्रयोगात्मक प्रश्नहरू: `git status` बुझ्ने, राम्रो Commit मेसेज (`feat:`, `fix:`, `docs:`) लेख्ने, `.gitignore` र `.gitattributes` को फरक र ओपन-सोर्स योगदान गर्ने तरिका।',
    },
    points: [
      {
        heading: { en: 'What makes a Good Commit Message?', ne: 'राम्रो Commit मेसेज कस्तो हुनुपर्छ?' },
        explanation: {
          en: 'Short, clear, explains WHAT and WHY, and uses a consistent prefix like feat:, fix:, docs:, refactor:. Example: git commit -m "feat: add user login API".',
          ne: 'छोटो, स्पष्ट, किन परिवर्तन गरियो बुझिने र `feat:`, `fix:`, `docs:` जस्ता सुरुवाती चिन्ह भएको हुनुपर्छ। उदाहरण: `git commit -m "feat: add user login API"`।',
        },
        command: 'git commit -m "feat: add user login API"',
      },
      {
        heading: { en: '.gitignore vs .gitattributes', ne: '.gitignore र .gitattributes बीच फरक' },
        explanation: {
          en: '.gitignore tells Git which unwanted files/folders to ignore (node_modules/, *.log, .env). .gitattributes controls how Git handles file types (text vs binary, diff, line endings).',
          ne: '`.gitignore` ले कुन फाइल Git मा नराख्ने (`node_modules/`, `*.log`, `.env`) बताउँछ। `.gitattributes` ले फाइल कसरी ह्यान्डल गर्ने (text/binary, लाइन एन्डिङ) नियम तोक्छ।',
        },
      },
    ],
    table: {
      title: { en: '.gitignore vs .gitattributes', ne: '.gitignore र .gitattributes तुलना' },
      headers: [
        { en: 'Feature', ne: 'विशेषता' },
        { en: '.gitignore', ne: '.gitignore' },
        { en: '.gitattributes', ne: '.gitattributes' },
      ],
      rows: [
        [
          { en: 'Purpose', ne: 'उद्देश्य' },
          { en: 'Tell Git which files/folders to skip', ne: 'नचाहिने फाइल/फोल्डर बेवास्ता गर्ने' },
          { en: 'Define file rules (text, binary, line endings)', ne: 'फाइलको प्रकृति (text/binary/EOL) तोक्ने' },
        ],
        [
          { en: 'Examples', ne: 'उदाहरण' },
          { en: 'node_modules/, *.log, .env', ne: 'node_modules/, *.log, .env' },
          { en: '*.txt text, *.png binary', ne: '*.txt text, *.png binary' },
        ],
      ],
    },
    interviewTip: {
      en: 'Never commit .env secret files or node_modules/—always add them to .gitignore on day one!',
      ne: 'पासवर्ड/API Key भएको `.env` र भारी `node_modules/` फोल्डर कहिल्यै Push नगर्नुहोस्—सुरुकै दिन `.gitignore` मा राख्नुहोस्।',
    },
  },
  {
    pageNumber: 15,
    imageUrl: '/assets/aistudio/IMG_2352_02b1f532.jpeg',
    title: {
      en: 'Final Revision & Essential Cheat Sheet',
      ne: 'अन्तिम पुनरावलोकन र सम्पूर्ण कमान्ड चिट-सिट',
    },
    subtopic: {
      en: 'Top 10 Q&A, 8 One-Liners, 15 Essential Commands & Final Takeaways',
      ne: '१५ अत्यावश्यक कमान्ड, ८ एक-लाइन उत्तर र मुख्य निष्कर्ष',
    },
    summary: {
      en: 'Your 1-page master summary of everything in Git & GitHub: workflow (Add → Commit → Push → PR → Merge), 15 core commands, 8 rapid one-liners, and clean coding best practices.',
      ne: 'सम्पूर्ण Git र GitHub को एकै पृष्ठमा सारांश: कार्यप्रवाह (`Add → Commit → Push → PR → Merge`), १५ मुख्य कमान्ड, ८ एक-लाइन उत्तर र उत्कृष्ट अभ्यासहरू।',
    },
    points: [
      {
        heading: { en: 'Golden Workflow', ne: 'सम्पूर्ण कार्यप्रवाह (Workflow)' },
        explanation: {
          en: 'Edit Code → git add → git commit → git push → Open Pull Request (PR) → Code Review → Merge to main.',
          ne: 'कोड लेख्नुहोस् → `git add` → `git commit` → `git push` → Pull Request खोल्नुहोस् → Review → `main` मा Merge गर्नुहोस्।',
        },
      },
      {
        heading: { en: '8 Rapid One-Liners', ne: '८ छिटो याद गर्ने एक-लाइन परिभाषाहरू' },
        explanation: {
          en: 'Repository = code + history storage · Branch = separate work line · Staging = pre-commit index · HEAD = current pointer · origin = default remote · Fork = personal repo copy · Stash = temp save · Clone = download remote repo.',
          ne: 'Repo = कोड र इतिहास भण्डार · Branch = छुट्टै शाखा · Staging = सेभअघिको तयारी क्षेत्र · HEAD = हालको स्थान · origin = डिफल्ट रिमोट · Fork = आफ्नै कपी · Stash = अस्थायी सेभ · Clone = अनलाइन रिपो डाउनलोड।',
        },
      },
    ],
    interviewTip: {
      en: 'Now head to the "Commands", "Coding Basics", and "Quiz" tabs to practice hands-on!',
      ne: 'अब "कमान्डहरू", "कोडिङ आधारभूत" र "क्विज" ट्याबमा गएर प्रयोगात्मक अभ्यास गर्नुहोस्!',
    },
  },
];

export const GIT_COMMANDS_CATALOG: readonly GitCommandEntry[] = [
  {
    id: 'git-version',
    command: 'git --version',
    syntax: 'git --version',
    category: 'setup',
    safety: 'safe',
    whatItDoes: {
      en: 'Checks whether Git is installed and shows its version number.',
      ne: 'कम्प्युटरमा Git इन्स्टल छ कि छैन र कुन भर्सन हो भनेर जाँच्छ।',
    },
    whenToUse: {
      en: 'Right after installing Git on Windows, macOS, or Linux.',
      ne: 'Git इन्स्टल गरिसकेपछि पहिलो पटक जाँच्न।',
    },
    example: 'git --version',
    simulatedOutput: 'git version 2.44.0',
  },
  {
    id: 'git-config',
    command: 'git config --global',
    syntax: 'git config --global user.name "Name"',
    category: 'setup',
    safety: 'safe',
    whatItDoes: {
      en: 'Sets your author name, email, default editor, and default branch for all Git commits.',
      ne: 'सबै Git सेभ (Commit) मा देखिने तपाईंको नाम, इमेल, एडिटर र मुख्य ब्रान्च सेट गर्छ।',
    },
    whenToUse: {
      en: 'Once on a new PC before making your first commit.',
      ne: 'नयाँ कम्प्युटरमा पहिलो पटक कोडिङ सुरु गर्नुअघि।',
    },
    example: 'git config --global user.name "Aarav"\ngit config --global user.email "aarav@example.com"',
    simulatedOutput: 'user.name=Aarav\nuser.email=aarav@example.com\ninit.defaultbranch=main',
  },
  {
    id: 'git-init',
    command: 'git init',
    syntax: 'git init',
    category: 'setup',
    safety: 'safe',
    whatItDoes: {
      en: 'Creates a new local Git repository (hidden .git folder) inside your current project folder.',
      ne: 'तपाईंको हालको फोल्डरमा लुकेको `.git` फोल्डर बनाएर नयाँ Git प्रोजेक्ट सुरु गर्छ।',
    },
    whenToUse: {
      en: 'When starting a brand-new coding project on your computer.',
      ne: 'कम्प्युटरमा नयाँ प्रोजेक्ट सुरु गर्दा।',
    },
    example: 'git init',
    simulatedOutput: 'Initialized empty Git repository in /my-project/.git/',
  },
  {
    id: 'git-clone',
    command: 'git clone',
    syntax: 'git clone <repository-url>',
    category: 'remote',
    safety: 'safe',
    whatItDoes: {
      en: 'Downloads an entire GitHub repository onto your computer with full history and remote link.',
      ne: 'GitHub मा भएको प्रोजेक्टलाई पूरा इतिहाससहित तपाईंको कम्प्युटरमा डाउनलोड/कपी गर्छ।',
    },
    whenToUse: {
      en: 'When you want to copy an existing GitHub project to work on locally.',
      ne: 'GitHub मा रहेको कुनै प्रोजेक्ट कम्प्युटरमा ल्याएर काम गर्नुपर्दा।',
    },
    example: 'git clone https://github.com/user/my-school-app.git',
    simulatedOutput: "Cloning into 'my-school-app'...\nReceiving objects: 100% (128/128), done.",
  },
  {
    id: 'git-status',
    command: 'git status',
    syntax: 'git status',
    category: 'daily',
    safety: 'safe',
    whatItDoes: {
      en: 'Shows current branch and lists modified, staged, and untracked files.',
      ne: 'हालको ब्रान्च र कुन फाइल बदलियो (Modified), कुन तयार छ (Staged) वा कुन नयाँ छ (Untracked) देखाउँछ।',
    },
    whenToUse: {
      en: 'Before adding, committing, or switching branches—use it often!',
      ne: 'हरेक `add` वा `commit` गर्नुअघि अवस्था बुझ्न।',
    },
    example: 'git status',
    simulatedOutput: 'On branch main\nChanges to be committed:\n  new file:   src/App.tsx\nChanges not staged for commit:\n  modified:   README.md',
  },
  {
    id: 'git-add',
    command: 'git add',
    syntax: 'git add <file>  (or git add .)',
    category: 'daily',
    safety: 'safe',
    whatItDoes: {
      en: 'Adds modified or new files into the Staging Area so they will be included in your next commit.',
      ne: 'बदलिएका वा नयाँ फाइललाई Commit गर्नको लागि Staging Area मा राख्छ।',
    },
    whenToUse: {
      en: 'After editing files and right before running git commit.',
      ne: 'कोड एडिट गरिसकेपछि सेभ (`commit`) गर्नु ठीक अघि।',
    },
    example: 'git add .',
    simulatedOutput: 'Staged all modified and new files for the next commit.',
  },
  {
    id: 'git-commit',
    command: 'git commit',
    syntax: 'git commit -m "clear message"',
    category: 'daily',
    safety: 'safe',
    whatItDoes: {
      en: 'Saves a permanent snapshot of all staged changes into your local repository with a unique ID (hash).',
      ne: 'स्टेज गरिएका परिवर्तनलाई स्पष्ट मेसेज र युनिक ID सहित लोकल रिपोजिटरीमा स्थायी रूपमा सेभ गर्छ।',
    },
    whenToUse: {
      en: 'Whenever you finish a small logical unit of work or bug fix.',
      ne: 'कुनै सानो फिचर वा बग फिक्स पूरा भएपछि।',
    },
    example: 'git commit -m "feat: add Nepali Git guide"',
    simulatedOutput: '[main a4f29c1] feat: add Nepali Git guide\n 2 files changed, 84 insertions(+)',
  },
  {
    id: 'git-diff',
    command: 'git diff',
    syntax: 'git diff  (or git diff --staged)',
    category: 'daily',
    safety: 'safe',
    whatItDoes: {
      en: 'Shows exact line-by-line additions (+) and deletions (-) in your files.',
      ne: 'फाइलमा कुन लाइन थपियो (`+`) र कुन लाइन हट्यो (`-`) भनेर एक-एक देखाउँछ।',
    },
    whenToUse: {
      en: 'To double-check your code edits before committing.',
      ne: 'Commit गर्नुअघि आफ्नो कोड गल्ती छ कि छैन भनेर जाँच्न।',
    },
    example: 'git diff',
    simulatedOutput: '--- a/README.md\n+++ b/README.md\n@@ -1,2 +1,3 @@\n # MY SMART SCHOOL\n+Added Git & Coding Guide',
  },
  {
    id: 'git-log',
    command: 'git log',
    syntax: 'git log --oneline',
    category: 'daily',
    safety: 'safe',
    whatItDoes: {
      en: 'Displays the commit history (newest first) with commit IDs, author, date, and messages.',
      ne: 'अहिलेसम्म गरिएका सबै Commit को इतिहास (नयाँमाथि) देखाउँछ।',
    },
    whenToUse: {
      en: 'When reviewing past changes or finding a commit hash to revert/cherry-pick.',
      ne: 'पुरानो परिवर्तन हेर्न वा कुनै खास Commit ID खोज्न।',
    },
    example: 'git log --oneline',
    simulatedOutput: 'a4f29c1 (HEAD -> main) feat: add Nepali Git guide\n7d10e42 fix: improve login speed\n3b9c810 Initial commit',
  },
  {
    id: 'git-show',
    command: 'git show',
    syntax: 'git show <commit-hash>',
    category: 'daily',
    safety: 'safe',
    whatItDoes: {
      en: 'Displays full details (author, message, and exact code diff) of one specific commit.',
      ne: 'कुनै एउटा खास Commit को पूरा विवरण र बदलिएको कोड देखाउँछ।',
    },
    whenToUse: {
      en: 'When inspecting what a specific past commit changed.',
      ne: 'कुनै पुरानो Commit मा के-के बदलिएको थियो भनेर हेर्न।',
    },
    example: 'git show a4f29c1',
    simulatedOutput: 'commit a4f29c1\nAuthor: Developer Jahagir\nMessage: feat: add Nepali Git guide',
  },
  {
    id: 'git-branch',
    command: 'git branch',
    syntax: 'git branch [name]  |  git branch -d <name>',
    category: 'branch',
    safety: 'safe',
    whatItDoes: {
      en: 'Lists branches, creates a new branch, renames (-m), or deletes a merged branch (-d).',
      ne: 'सबै ब्रान्च हेर्न, नयाँ ब्रान्च बनाउन, नाम बदल्न (`-m`) वा हटाउन (`-d`) प्रयोग हुन्छ।',
    },
    whenToUse: {
      en: 'Before starting a new feature so main stays safe and clean.',
      ne: 'मुख्य कोड नबिगारी नयाँ फिचर सुरु गर्न।',
    },
    example: 'git branch feature/quiz',
    simulatedOutput: '* main\n  feature/quiz',
  },
  {
    id: 'git-switch',
    command: 'git switch',
    syntax: 'git switch <branch>  (or git switch -c <new-branch>)',
    category: 'branch',
    safety: 'safe',
    whatItDoes: {
      en: 'Modern, clear command to switch to an existing branch (or create & switch with -c).',
      ne: 'अर्को ब्रान्चमा जानको लागि नयाँ र सरल कमान्ड (`-c` ले बनाएर सिधै लैजान्छ)।',
    },
    whenToUse: {
      en: 'Whenever moving between main and feature/bugfix branches.',
      ne: 'एउटा ब्रान्चबाट अर्को ब्रान्चमा काम सार्दा।',
    },
    example: 'git switch -c feature/dark-mode',
    simulatedOutput: "Switched to a new branch 'feature/dark-mode'",
  },
  {
    id: 'git-merge',
    command: 'git merge',
    syntax: 'git merge <branch>',
    category: 'branch',
    safety: 'caution',
    whatItDoes: {
      en: 'Combines changes from the specified branch into your current branch.',
      ne: 'अर्को ब्रान्चमा गरिएको कामलाई हालको ब्रान्चमा जोडिदिन्छ।',
    },
    whenToUse: {
      en: 'When a feature branch is finished and tested, to bring it into main.',
      ne: 'नयाँ फिचर पूरा भएर जाँच गरिसकेपछि `main` मा मिलाउन।',
    },
    example: 'git merge feature/quiz',
    simulatedOutput: 'Updating 7d10e42..a4f29c1\nFast-forward\n src/Quiz.tsx | 42 +++++++++++++++++++\n 1 file changed, 42 insertions(+)',
  },
  {
    id: 'git-remote',
    command: 'git remote',
    syntax: 'git remote -v  |  git remote add origin <url>',
    category: 'remote',
    safety: 'safe',
    whatItDoes: {
      en: 'Lists, adds, or removes remote GitHub repository connections.',
      ne: 'कम्प्युटरको प्रोजेक्ट कुन GitHub URL सँग जोडिएको छ भनेर हेर्न वा जोड्न प्रयोग हुन्छ।',
    },
    whenToUse: {
      en: 'When linking a local project created with git init to GitHub.',
      ne: '`git init` बाट बनाएको प्रोजेक्टलाई पहिलो पटक GitHub सँग जोड्दा।',
    },
    example: 'git remote -v',
    simulatedOutput: 'origin  https://github.com/user/my-school-app.git (fetch)\norigin  https://github.com/user/my-school-app.git (push)',
  },
  {
    id: 'git-push',
    command: 'git push',
    syntax: 'git push origin <branch>',
    category: 'remote',
    safety: 'safe',
    whatItDoes: {
      en: 'Uploads your local commits to the remote GitHub repository.',
      ne: 'तपाईंको कम्प्युटरमा सेभ भएका Commit हरूलाई GitHub सर्भरमा अपलोड गर्छ।',
    },
    whenToUse: {
      en: 'After committing changes locally so they are backed up and live on GitHub.',
      ne: 'कम्प्युटरमा Commit गरिसकेपछि GitHub मा पठाउन।',
    },
    example: 'git push origin main',
    simulatedOutput: 'Enumerating objects: 5, done.\nTo https://github.com/user/my-school-app.git\n   7d10e42..a4f29c1  main -> main',
  },
  {
    id: 'git-pull',
    command: 'git pull',
    syntax: 'git pull origin <branch>',
    category: 'remote',
    safety: 'caution',
    whatItDoes: {
      en: 'Fetches the latest commits from GitHub and immediately merges them into your current branch.',
      ne: 'GitHub बाट नयाँ अपडेट डाउनलोड गरेर सिधै तपाईंको हालको ब्रान्चमा मर्ज गर्छ।',
    },
    whenToUse: {
      en: 'Before starting work or before pushing so your local code stays up to date.',
      ne: 'काम सुरु गर्नुअघि वा `push` गर्नुअघि नयाँ कोड ल्याउन।',
    },
    example: 'git pull origin main',
    simulatedOutput: 'From https://github.com/user/my-school-app\n * branch main -> FETCH_HEAD\nAlready up to date.',
  },
  {
    id: 'git-fetch',
    command: 'git fetch',
    syntax: 'git fetch origin',
    category: 'remote',
    safety: 'safe',
    whatItDoes: {
      en: 'Downloads remote updates from GitHub WITHOUT merging or modifying your local files.',
      ne: 'GitHub बाट नयाँ जानकारी डाउनलोड गर्छ तर तपाईंको फाइलमा सिधै मर्ज गर्दैन।',
    },
    whenToUse: {
      en: 'When you want to safely preview teammates’ commits before merging.',
      ne: 'मर्ज गर्नुअघि अरूले के परिवर्तन गरे भनेर सुरक्षित रूपमा हेर्न।',
    },
    example: 'git fetch origin',
    simulatedOutput: 'From https://github.com/user/my-school-app\n   7d10e42..a4f29c1  main -> origin/main',
  },
  {
    id: 'git-restore',
    command: 'git restore',
    syntax: 'git restore <file>  |  git restore --staged <file>',
    category: 'undo',
    safety: 'caution',
    whatItDoes: {
      en: 'Discards uncommitted file changes or removes a file from the Staging Area.',
      ne: 'फाइलमा गरिएको सेभ नभएको परिवर्तन हटाउँछ वा स्टेज गरिएको फाइललाई अनस्टेज गर्छ।',
    },
    whenToUse: {
      en: 'When you accidentally broke a file and want its last committed version back.',
      ne: 'कुनै फाइल गल्तीले बिग्रियो र पुरानो अवस्थामा फर्काउनु पर्यो भने।',
    },
    example: 'git restore --staged README.md',
    simulatedOutput: 'Unstaged README.md cleanly (file edits kept safely).',
  },
  {
    id: 'git-revert',
    command: 'git revert',
    syntax: 'git revert <commit-hash>',
    category: 'undo',
    safety: 'safe',
    whatItDoes: {
      en: 'Safely undoes an earlier commit by creating a NEW reverse commit (keeps full history intact).',
      ne: 'इतिहास नबिगारी पुरानो गलत Commit लाई उल्ट्याउने एउटा नयाँ Commit बनाउँछ।',
    },
    whenToUse: {
      en: 'Best way to undo a commit that has ALREADY been pushed to GitHub.',
      ne: 'GitHub मा Push भइसकेको गलत परिवर्तन सुरक्षित रूपमा फिर्ता लिन।',
    },
    example: 'git revert a4f29c1',
    simulatedOutput: '[main f91c02b] Revert "feat: add Nepali Git guide"\n 1 file changed, 12 deletions(-)',
  },
  {
    id: 'git-reset',
    command: 'git reset',
    syntax: 'git reset --soft HEAD~1  |  git reset --hard <id>',
    category: 'undo',
    safety: 'danger',
    whatItDoes: {
      en: 'Moves the branch pointer back to an earlier commit. --soft keeps edits; --hard permanently deletes edits!',
      ne: 'ब्रान्चलाई पुरानो Commit मा फर्काउँछ। `--soft` ले कोड बचाउँछ तर `--hard` ले सबै परिवर्तन सधैँका लागि मेटाउँछ।',
    },
    whenToUse: {
      en: 'Only on local unpushed commits (avoid --hard unless you truly want to discard everything).',
      ne: 'पुश नगरिएको लोकल गल्ती हटाउन मात्र (`--hard` अत्यन्त सावधानीपूर्वक चलाउनुहोस्)।',
    },
    example: 'git reset --soft HEAD~1',
    simulatedOutput: 'HEAD moved back 1 commit; changes preserved in Staging Area.',
  },
  {
    id: 'git-stash',
    command: 'git stash / pop',
    syntax: 'git stash  |  git stash pop',
    category: 'advanced',
    safety: 'safe',
    whatItDoes: {
      en: 'Temporarily hides uncommitted edits in a drawer so you can switch branches, then brings them back with pop.',
      ne: 'अधुरो कामलाई अस्थायी रूपमा थन्क्याएर अर्को ब्रान्चमा जान दिन्छ र पछि `pop` ले फेरि ल्याउँछ।',
    },
    whenToUse: {
      en: 'When an urgent bug appears while you are halfway through another feature.',
      ne: 'एउटा काम गर्दागर्दै बीचमै अर्को जरुरी काम गर्नुपर्दा।',
    },
    example: 'git stash\ngit stash pop',
    simulatedOutput: 'Saved working directory and index state WIP on main: a4f29c1',
  },
  {
    id: 'git-rebase',
    command: 'git rebase',
    syntax: 'git rebase <base-branch>',
    category: 'advanced',
    safety: 'caution',
    whatItDoes: {
      en: 'Replays your branch commits neatly on top of another branch for a straight, clean commit history.',
      ne: 'तपाईंको ब्रान्चका कमिटलाई अर्को ब्रान्चको माथि सिधा लाइनमा मिलाएर राख्छ।',
    },
    whenToUse: {
      en: 'On your own local feature branch before opening a Pull Request.',
      ne: 'Pull Request खोल्नुअघि आफ्नो लोकल ब्रान्चको इतिहास सफा बनाउन।',
    },
    example: 'git rebase main',
    simulatedOutput: 'Successfully rebased and updated refs/heads/feature/quiz.',
  },
  {
    id: 'git-cherry-pick',
    command: 'git cherry-pick',
    syntax: 'git cherry-pick <commit-hash>',
    category: 'advanced',
    safety: 'safe',
    whatItDoes: {
      en: 'Copies one exact commit from another branch into your current branch.',
      ne: 'अर्को ब्रान्चको केवल एउटा खास Commit मात्र हालको ब्रान्चमा कपी गर्छ।',
    },
    whenToUse: {
      en: 'When you only want a single bug fix without merging the whole branch.',
      ne: 'पूरा ब्रान्च मर्ज नगरी एउटा मात्र जरुरी सुधार तान्नुपर्दा।',
    },
    example: 'git cherry-pick 7d10e42',
    simulatedOutput: '[main c318b90] fix: improve login speed\n 1 file changed, 6 insertions(+)',
  },
  {
    id: 'git-tag',
    command: 'git tag',
    syntax: 'git tag -a v1.0 -m "Release"  |  git push origin --tags',
    category: 'advanced',
    safety: 'safe',
    whatItDoes: {
      en: 'Labels a milestone commit with a version number (like v1.0, v2.0) for software releases.',
      ne: 'सफ्टवेयरको रिलिज भर्सन (`v1.0`, `v2.0`) चिन्ह लगाउन प्रयोग हुन्छ।',
    },
    whenToUse: {
      en: 'Whenever you publish a new app version or APK/EXE release.',
      ne: 'नयाँ एप भर्सन वा APK/EXE रिलिज गर्दा।',
    },
    example: 'git tag -a v1.2.0 -m "Added Git & Coding Guide"',
    simulatedOutput: 'Created annotated tag v1.2.0 -> push with: git push origin v1.2.0',
  },
  {
    id: 'github-pr',
    command: 'Pull Request (PR)',
    syntax: 'GitHub UI → Pull Requests → New Pull Request',
    category: 'github',
    safety: 'safe',
    whatItDoes: {
      en: 'Proposes merging your branch changes into main so teammates can review code, discuss, and approve.',
      ne: 'आफूले बनाएको ब्रान्चको कोड मुख्य ब्रान्चमा जोड्न अनुरोध पठाउँछ जहाँ टिमले कोड जाँच गर्छ।',
    },
    whenToUse: {
      en: 'After pushing a feature branch in team or open-source projects.',
      ne: 'टिम प्रोजेक्ट वा ओपन-सोर्समा नयाँ काम पुश गरिसकेपछि।',
    },
    example: 'feature/login  →  PR #14  →  Code Review  →  Merge into main',
    simulatedOutput: 'PR #14 Opened: "Add student login" — Ready for Code Review & Checks!',
  },
  {
    id: 'github-actions',
    command: 'GitHub Actions (CI/CD)',
    syntax: '.github/workflows/build.yml',
    category: 'github',
    safety: 'safe',
    whatItDoes: {
      en: 'Automatically builds, tests, bumps versions, and deploys your Web/APK/EXE app on every push.',
      ne: 'हरेक Push मा आफैँ कोड जाँच्ने, भर्सन बढाउने र Web/APK/EXE बिल्ड गरी डिप्लोय गर्ने अटोमेटिक प्रणाली।',
    },
    whenToUse: {
      en: 'Whenever you want automatic builds, releases, and error checks without manual work.',
      ne: 'म्यानुअल झन्झटबिना अटोमेटिक बिल्ड र रिलिज चलाउन।',
    },
    example: 'on: push (main) → Run Tests → Build APK & EXE → Publish Release',
    simulatedOutput: 'Workflow "Build APK & EXE" succeeded in 2m 18s (Release published).',
  },
  {
    id: 'github-gitignore',
    command: '.gitignore',
    syntax: 'node_modules/\n.env\n*.log',
    category: 'github',
    safety: 'safe',
    whatItDoes: {
      en: 'Lists files and folders Git must ignore so heavy packages and secret keys never upload to GitHub.',
      ne: 'कुन फाइल वा फोल्डर Git मा नराख्ने (`node_modules/`, `.env`, लग फाइल) भनेर सूची राख्ने फाइल।',
    },
    whenToUse: {
      en: 'In every single coding project right from the start.',
      ne: 'हरेक कोडिङ प्रोजेक्ट सुरु गर्नेबित्तिकै।',
    },
    example: 'node_modules/\ndist/\n.env\n*.log',
    simulatedOutput: 'Git will automatically skip node_modules/, dist/, .env, and *.log.',
  },
];

export const CODING_CONCEPTS_CATALOG: readonly CodingConceptEntry[] = [
  {
    id: 'coding-what',
    group: 'core',
    title: {
      en: 'What is Coding / Programming?',
      ne: 'कोडिङ (Coding) के हो र यसले के काम गर्छ?',
    },
    whatItIs: {
      en: 'Coding is writing step-by-step instructions in a language computers understand (like JavaScript, TypeScript, or Python) to build websites, mobile apps, games, and software.',
      ne: 'कम्प्युटरलाई के काम कसरी गर्ने भनेर स्पष्ट चरणबद्ध निर्देशन लेख्नु नै कोडिङ (Coding) हो। यसैबाट वेबसाइट, मोबाइल एप, गेम र स्कुल/व्यापारका सफ्टवेयर बन्छन्।',
    },
    realLifeExample: {
      en: 'Just like a cooking recipe tells a chef exact steps (boil water → add tea → add milk), code tells a computer exact steps to run your app.',
      ne: 'जसरी चिया पकाउने तरिका (पानी उमाल्ने → चियापत्ती हाल्ने → दूध हाल्ने) चरणबद्ध हुन्छ, कोडिङ पनि कम्प्युटरलाई दिइने त्यस्तै स्पष्ट निर्देशन हो।',
    },
    codeSnippet: 'const school = "MY SMART SCHOOL";\nconsole.log("Namaste, " + school);',
  },
  {
    id: 'coding-variables',
    group: 'core',
    title: {
      en: 'Variables & Data Types (भण्डारण र प्रकार)',
      ne: 'Variables र Data Types — डेटा कसरी सेभ हुन्छ?',
    },
    whatItIs: {
      en: 'A variable is a labeled container that stores data in memory. Common types are String (text), Number (digits), Boolean (true/false), Array (list), and Object (structured record).',
      ne: 'Variable भनेको नाम लेखिएको बट्टा जस्तै हो जसमा डेटा राखिन्छ। मुख्य प्रकार: String (अक्षर), Number (अङ्क), Boolean (सही/गलत), Array (सूची) र Object (पूरा विवरण)।',
    },
    realLifeExample: {
      en: 'Like jars in a kitchen labeled "Sugar", "Salt", and "Rice"—each variable name holds its value.',
      ne: 'भान्सामा "चिनी", "नुन", "चामल" लेखेको बट्टा जस्तै—प्रत्येक Variable ले आफ्नो मान सुरक्षित राख्छ।',
    },
    codeSnippet: 'const studentName = "Sita";   // String (अक्षर)\nlet marks = 95;               // Number (अङ्क)\nconst passed = true;          // Boolean (हो/होइन)',
  },
  {
    id: 'coding-conditions',
    group: 'core',
    title: {
      en: 'Conditions (if / else — निर्णय लिने)',
      ne: 'Conditions (if / else) — कम्प्युटरले निर्णय कसरी लिन्छ?',
    },
    whatItIs: {
      en: 'Conditions let a program make decisions based on rules—doing one action if a test is true and another if false.',
      ne: 'कुनै अवस्था सही (`true`) भए एउटा काम र गलत (`false`) भए अर्को काम गर्ने तर्कलाई Condition भनिन्छ।',
    },
    realLifeExample: {
      en: 'If it is raining → take an umbrella; else → walk freely. In apps: if password is right → open dashboard.',
      ne: 'यदि पानी पर्यो भने छाता ओढ्ने, नत्र त्यसै हिँड्ने। सफ्टवेयरमा: यदि पासवर्ड मिल्यो भने लगइन खोल्ने, नत्र एरर देखाउने।',
    },
    codeSnippet: 'if (marks >= 40) {\n  console.log("Pass / उत्तीर्ण!");\n} else {\n  console.log("Try again / फेरि प्रयास गर्नुहोस्");\n}',
  },
  {
    id: 'coding-loops',
    group: 'core',
    title: {
      en: 'Loops (for / while — दोहोर्याउने काम)',
      ne: 'Loops (for / while) — एउटै काम धेरै पटक गर्ने',
    },
    whatItIs: {
      en: 'Loops repeat a block of code automatically until a goal is reached—saving hundreds of lines of manual code.',
      ne: 'एउटै काम १०, १०० वा १००० पटक आफैँ दोहोर्याउन Loop प्रयोग हुन्छ, जसले कोड छोटो र छिटो बनाउँछ।',
    },
    realLifeExample: {
      en: 'Checking attendance for every student in a class list from roll 1 to roll 40 automatically.',
      ne: 'कक्षाका रोल नं. १ देखि ४० सम्मका सबै विद्यार्थीको हाजिरी एक-एक गरी जाँच्ने जस्तै।',
    },
    codeSnippet: 'for (let i = 1; i <= 5; i++) {\n  console.log("Lesson " + i);\n}',
  },
  {
    id: 'coding-functions',
    group: 'core',
    title: {
      en: 'Functions (पुनः प्रयोग हुने मेसिन)',
      ne: 'Functions — एकपटक बनाउने, जतिपटक पनि चलाउने',
    },
    whatItIs: {
      en: 'A function is a reusable mini-program that takes input (parameters), performs a task, and returns an output.',
      ne: 'Function भनेको सानो मेसिन जस्तै हो—एकपटक कोड लेखेर नाम दिएपछि जतिपटक चाहियो त्यतिपटक बोलाएर चलाउन मिल्छ।',
    },
    realLifeExample: {
      en: 'Like a calculator button or a mixer grinder: give inputs (2 numbers) → it returns the sum immediately.',
      ne: 'क्याल्कुलेटरको जोड्ने बटन जस्तै—दुई अङ्क दिनुहोस्, तुरुन्तै जोडफल दिन्छ।',
    },
    codeSnippet: 'function addNumbers(a: number, b: number) {\n  return a + b;\n}\naddNumbers(10, 25); // 35',
  },
  {
    id: 'coding-debugging',
    group: 'core',
    title: {
      en: 'Bugs, Debugging & Terminal (CLI)',
      ne: 'Bug, Debugging र Terminal को काम',
    },
    whatItIs: {
      en: 'A Bug is a mistake in code. Debugging is finding and fixing the root cause. Terminal/CLI is the text command window where you run Git, build apps, and run tests.',
      ne: 'कोडमा आएको गल्तीलाई Bug र त्यसलाई पत्ता लगाएर सच्याउने कामलाई Debugging भनिन्छ। Terminal (CLI) त्यो कमान्ड बक्स हो जहाँ `git`, `npm run build` जस्ता कमान्ड चलाइन्छ।',
    },
    realLifeExample: {
      en: 'Like a mechanic inspecting an engine to find which wire is loose before repairing it.',
      ne: 'मेकानिकले गाडीको कुन तार खुस्किएको छ पत्ता लगाएर मर्मत गरेजस्तै।',
    },
    codeSnippet: 'npm run lint   # Check TypeScript errors\nnpm run build  # Build production website',
  },
  {
    id: 'arch-frontend-backend',
    group: 'architecture',
    title: {
      en: 'Frontend vs Backend vs Database vs API',
      ne: 'Frontend, Backend, Database र API — कसको के काम?',
    },
    whatItIs: {
      en: 'Frontend = what users see & click (React, HTML, CSS). Backend = server brain handling rules & security (Node.js/Express, Cloudflare Worker). Database = permanent storage (Firestore, SQL). API = messenger carrying requests between Frontend and Backend.',
      ne: 'Frontend = स्क्रिनमा देखिने डिजाइन र बटन (React, HTML, CSS)। Backend = पछाडि चल्ने सर्भर दिमाग (Node.js, Worker)। Database = डेटा स्थायी राख्ने भण्डार (Firestore, SQL)। API = Frontend र Backend बीच सन्देश ओसारपसार गर्ने हुलाकी।',
    },
    realLifeExample: {
      en: 'Restaurant analogy: Dining table/menu = Frontend · Waiter = API · Kitchen/Chef = Backend · Pantry/Fridge = Database.',
      ne: 'होटल उदाहरण: मेनु र टेबल = Frontend · वेटर = API · भान्सा/कुक = Backend · स्टोर/फ्रिज = Database।',
    },
    codeSnippet: '// Frontend asks Backend via API:\nconst res = await fetch("/api/health");\nconst data = await res.json();',
  },
  {
    id: 'lang-html-css',
    group: 'languages',
    title: {
      en: 'HTML & CSS (Structure & Beauty)',
      ne: 'HTML र CSS — वेबसाइटको ढाँचा र सुन्दरता',
    },
    whatItIs: {
      en: 'HTML creates the skeleton/content of a web page (headings, text, buttons, images). CSS styles colors, fonts, spacing, and mobile/desktop layouts (Tailwind CSS makes this super fast).',
      ne: 'HTML ले वेबसाइटको हड्डी/ढाँचा बनाउँछ (शीर्षक, बटन, फोटो)। CSS ले रङ, फन्ट, साइज र मोबाइल/कम्प्युटर डिजाइन सुन्दर बनाउँछ।',
    },
    realLifeExample: {
      en: 'HTML = bricks & walls of a house; CSS = paint, windows, and interior decoration.',
      ne: 'HTML = घरको इँटा र पर्खाल; CSS = रङरोगन, झ्यालढोका र सजावट।',
    },
    codeSnippet: '<button class="bg-teal-700 text-white px-4 py-2 rounded-lg">\n  पढाइ सुरु गर्नुहोस्\n</button>',
  },
  {
    id: 'lang-js-ts',
    group: 'languages',
    title: {
      en: 'JavaScript & TypeScript (Interactivity & Safety)',
      ne: 'JavaScript र TypeScript — वेबसाइटमा प्राण भर्ने भाषा',
    },
    whatItIs: {
      en: 'JavaScript makes buttons click, calculators compute, and apps interactive. TypeScript adds type-checking on top of JavaScript so bugs are caught BEFORE users ever see them.',
      ne: 'JavaScript ले बटन क्लिक, हिसाब, गेम र एपलाई जीवन्त बनाउँछ। TypeScript ले JavaScript मा टाइप जाँच थप्छ, जसले गर्दा एप चलाउनुअघि नै गल्ती पत्ता लाग्छ।',
    },
    realLifeExample: {
      en: 'In a house: HTML is walls, CSS is paint, and JavaScript/TypeScript is electricity & switches that make lights turn on!',
      ne: 'घरमा HTML पर्खाल, CSS रङ हो भने JavaScript/TypeScript बिजुली र स्विच हो जसले बत्ती बाल्छ।',
    },
    codeSnippet: 'interface Student { name: string; grade: number; }\nconst s: Student = { name: "Rohan", grade: 5 };',
  },
  {
    id: 'lang-python-sql',
    group: 'languages',
    title: {
      en: 'Python, Java & SQL (AI, Apps & Databases)',
      ne: 'Python, Java र SQL — कुन भाषा के काममा प्रयोग हुन्छ?',
    },
    whatItIs: {
      en: 'Python is easy to read and top choice for AI, automation & science. Java/Kotlin powers Android apps & enterprise servers. SQL queries and organizes tables inside relational databases.',
      ne: 'Python सिक्न सरल छ र AI/विज्ञान/अटोमेसनमा उत्कृष्ट छ। Java/Kotlin एन्ड्रोइड एप र ठूला सर्भरमा प्रयोग हुन्छ। SQL डेटाबेसबाट डेटा खोज्न र सुरक्षित राख्न प्रयोग हुन्छ।',
    },
    realLifeExample: {
      en: 'Each language is a specialized tool—just like a screwdriver, hammer, and wrench each have a best job.',
      ne: 'हरेक कोडिङ भाषा विशेष कामको औजार हो—आवश्यकताअनुसार सही भाषा छानिन्छ।',
    },
    codeSnippet: '# Python:\nfor n in range(1, 4):\n    print("Hello", n)\n\n-- SQL:\nSELECT name, grade FROM students WHERE grade = 5;',
  },
];

export const GIT_INTERVIEW_QA: readonly GitInterviewQaItem[] = [
  {
    id: 'qa-1',
    pageRef: 13,
    question: { en: '1. What is Git and why is it used?', ne: '१. Git के हो र किन प्रयोग गरिन्छ?' },
    answer: {
      en: 'Git is a distributed version control system used to track source code changes, collaborate smoothly, and restore earlier versions anytime.',
      ne: 'Git एउटा Distributed Version Control System हो जसले कोडका परिवर्तन ट्र्याक गर्छ, टिमसँग मिलेर काम गर्न सजिलो बनाउँछ र आवश्यक पर्दा पुरानो भर्सनमा फर्किन मद्दत गर्छ।',
    },
  },
  {
    id: 'qa-2',
    pageRef: 13,
    question: { en: '2. What is the difference between Git and GitHub?', ne: '२. Git र GitHub बीच के फरक छ?' },
    answer: {
      en: 'Git is a local software tool installed on your computer that tracks code offline. GitHub is an online cloud platform that hosts Git repositories and adds PRs, Issues, Actions, and collaboration.',
      ne: 'Git कम्प्युटरमा अफलाइन चल्ने भर्सन कन्ट्रोल टूल हो। GitHub चाहिँ अनलाइन क्लाउड प्लेटफर्म हो जहाँ Git रिपोजिटरी होस्ट गरी टिमसँग सेयर र PR/Actions चलाइन्छ।',
    },
  },
  {
    id: 'qa-3',
    pageRef: 13,
    question: { en: '3. What is a repository (repo)?', ne: '३. Repository (Repo) भन्नाले के बुझिन्छ?' },
    answer: {
      en: 'A repository is a storage space containing your project files, branches, and full version history. It can be local (on your PC) or remote (on GitHub).',
      ne: 'प्रोजेक्टका सबै फाइल, ब्रान्च र पूरा परिवर्तन इतिहास सुरक्षित रहने स्थानलाई Repository भनिन्छ। यो कम्प्युटरमा (Local) वा GitHub मा (Remote) हुन्छ।',
    },
  },
  {
    id: 'qa-4',
    pageRef: 14,
    question: { en: '4. What is the Staging Area (Index)?', ne: '४. Staging Area (Index) को काम के हो?' },
    answer: {
      en: 'A temporary preparation zone between your Working Directory and Local Repository. You place chosen changes here with git add before permanently saving with git commit.',
      ne: 'Working Directory र Local Repository बीचको अस्थायी तयारी क्षेत्र हो। `git add` गरेर छानिएका फाइलहरू `git commit` हुनुअघि यहाँ बस्छन्।',
    },
    command: 'git add <file>',
  },
  {
    id: 'qa-5',
    pageRef: 14,
    question: { en: '5. What is a commit and a good commit message?', ne: '५. Commit के हो र राम्रो Commit मेसेज कस्तो हुन्छ?' },
    answer: {
      en: 'A commit is a saved snapshot of your project with a unique ID (hash). A good message is short, explains what & why, and uses prefixes like feat:, fix:, docs:.',
      ne: 'Commit भनेको युनिक ID सहित सेभ गरिएको प्रोजेक्टको स्न्यापसट हो। राम्रो मेसेज छोटो, स्पष्ट र `feat:`, `fix:`, `docs:` बाट सुरु भएको हुनुपर्छ।',
    },
    command: 'git commit -m "feat: add student quiz"',
  },
  {
    id: 'qa-6',
    pageRef: 13,
    question: { en: '6. What is a branch in Git?', ne: '६. Git मा Branch के हो?' },
    answer: {
      en: 'A separate movable line of development that lets you build a new feature or fix a bug without disturbing the stable main branch.',
      ne: 'मुख्य `main` कोडलाई असर नगरी नयाँ फिचर बनाउन वा बग फिक्स गर्न प्रयोग गरिने छुट्टै विकास शाखालाई Branch भनिन्छ।',
    },
    command: 'git switch -c feature/search',
  },
  {
    id: 'qa-7',
    pageRef: 13,
    question: { en: '7. What is a Pull Request (PR)?', ne: '७. Pull Request (PR) को काम के हो?' },
    answer: {
      en: 'A GitHub request proposing to merge changes from your branch/fork into another branch, allowing teammates to review code and discuss improvements first.',
      ne: 'आफ्नो ब्रान्च वा Fork मा गरिएको काम मुख्य ब्रान्चमा मर्ज गर्न पठाइने प्रस्ताव हो, जहाँ टिमले कोड जाँच (Code Review) गरेर स्वीकृति दिन्छ।',
    },
  },
  {
    id: 'qa-8',
    pageRef: 13,
    question: { en: '8. What is the difference between Merge and Rebase?', ne: '८. Merge र Rebase बीच के फरक छ?' },
    answer: {
      en: 'Merge joins two branches and keeps full branching history via a merge commit (safe & simple). Rebase replays commits on top of another branch for a clean linear history.',
      ne: 'Merge ले दुवै ब्रान्चको पूरा इतिहास राख्दै मर्ज कमिट बनाउँछ (सुरक्षित र सरल)। Rebase ले कमिटलाई अर्को ब्रान्चको माथि सिधा लाइनमा सार्छ।',
    },
  },
  {
    id: 'qa-9',
    pageRef: 14,
    question: { en: '9. What is a Merge Conflict and how do you fix it?', ne: '९. Merge Conflict के हो र कसरी मिलाउने?' },
    answer: {
      en: 'It happens when two branches edit the exact same lines of a file. Fix it by opening the file, choosing the right code, deleting <<<<<<< / ======= / >>>>>>> markers, then running git add and git commit.',
      ne: 'दुई ब्रान्चले एउटै फाइलको उही लाइन बदलेमा Merge Conflict आउँछ। फाइल खोली सही कोड राखेर `<<<<<<<`, `=======`, `>>>>>>>` चिन्ह हटाई `git add` र `git commit` गर्दा समस्या समाधान हुन्छ।',
    },
  },
  {
    id: 'qa-10',
    pageRef: 9,
    question: { en: '10. Difference between git pull and git fetch?', ne: '१०. git pull र git fetch बीच के फरक छ?' },
    answer: {
      en: 'git fetch only downloads remote updates without touching your files. git pull = git fetch + git merge (downloads and immediately merges into your current branch).',
      ne: '`git fetch` ले अपडेट डाउनलोड मात्र गर्छ तर तपाईंको फाइल बदल्दैन। `git pull` ले डाउनलोड गरेर सिधै हालको ब्रान्चमा मर्ज गरिदिन्छ।',
    },
  },
  {
    id: 'qa-11',
    pageRef: 15,
    question: { en: '11. Difference between git reset and git revert?', ne: '११. git reset र git revert बीच के फरक छ?' },
    answer: {
      en: 'git reset rewinds branch history (can erase commits/changes; local only). git revert creates a new commit that safely undoes a previous commit while preserving history (safe for shared repos).',
      ne: '`git reset` ले इतिहास पछाडि सार्छ (लोकल कामका लागि मात्र)। `git revert` ले इतिहास नहटाई पुरानो गल्ती उल्ट्याउने नयाँ कमिट बनाउँछ (टिमको लागि सुरक्षित)।',
    },
  },
  {
    id: 'qa-12',
    pageRef: 11,
    question: { en: '12. What is git stash?', ne: '१२. git stash को काम के हो?' },
    answer: {
      en: 'Temporarily saves uncommitted edits without making a commit so you can switch branches or pull cleanly, then restore later with git stash pop.',
      ne: 'Commit नगरीकन अधुरा परिवर्तनलाई अस्थायी रूपमा सुरक्षित राख्ने कमान्ड हो, जसलाई पछि `git stash pop` बाट फिर्ता ल्याउन सकिन्छ।',
    },
    command: 'git stash / git stash pop',
  },
  {
    id: 'qa-13',
    pageRef: 14,
    question: { en: '13. What is the use of .gitignore vs .gitattributes?', ne: '१३. .gitignore र .gitattributes को प्रयोग के हो?' },
    answer: {
      en: '.gitignore tells Git which files/folders to skip (node_modules/, .env, *.log). .gitattributes sets file-handling rules like text/binary and line endings.',
      ne: '`.gitignore` ले Git ले बेवास्ता गर्नुपर्ने फाइल (`node_modules/`, `.env`) तोक्छ। `.gitattributes` ले फाइलको text/binary र लाइन एन्डिङ नियम तय गर्छ।',
    },
  },
  {
    id: 'qa-14',
    pageRef: 14,
    question: { en: '14. What is a Fork in GitHub?', ne: '१४. GitHub मा Fork भनेको के हो?' },
    answer: {
      en: 'A personal copy of another user’s repository inside your GitHub account so you can edit safely and later submit a Pull Request.',
      ne: 'अरू कसैको GitHub प्रोजेक्टको आफ्नै अकाउन्टमा बनाइने व्यक्तिगत कपी हो, जसमा परिवर्तन गरेर पछि Pull Request पठाउन सकिन्छ।',
    },
  },
  {
    id: 'qa-15',
    pageRef: 15,
    question: { en: '15. What are HEAD, origin, and Git tags?', ne: '१५. HEAD, origin र Git tags के हुन्?' },
    answer: {
      en: 'HEAD points to your current commit/branch. origin is the default remote repository name. Git tags mark release points in history like v1.0 or v2.0.',
      ne: '`HEAD` ले हालको ब्रान्च/कमिट देखाउँछ, `origin` रिमोट रिपोको डिफल्ट नाम हो र `Git tags` ले `v1.0`, `v2.0` जस्ता रिलिज भर्सन चिन्ह लगाउँछ।',
    },
  },
  {
    id: 'qa-16',
    pageRef: 12,
    question: { en: '16. What is GitHub Actions (CI/CD)?', ne: '१६. GitHub Actions (CI/CD) ले के काम गर्छ?' },
    answer: {
      en: 'GitHub’s built-in automation engine that automatically tests, builds (Web/APK/EXE), and deploys your code whenever you push or merge.',
      ne: 'कोड Push वा Merge हुनासाथ आफैँ टेस्ट गर्ने, Web/APK/EXE बिल्ड गर्ने र लाइभ Deploy गर्ने GitHub को अटोमेसन टूल हो।',
    },
  },
];

export const GIT_CODING_QUIZ: readonly GitCodingQuizQuestion[] = [
  {
    id: 'q1',
    question: {
      en: 'Which tool tracks code changes offline on your local computer?',
      ne: 'कुन टूलले तपाईंको कम्प्युटरमा अफलाइन कोडको परिवर्तन ट्र्याक गर्छ?',
    },
    options: [
      { en: 'Git', ne: 'Git' },
      { en: 'GitHub Pages', ne: 'GitHub Pages' },
      { en: 'Web Browser', ne: 'वेब ब्राउजर' },
      { en: 'Cloud Hosting', ne: 'क्लाउड होस्टिङ' },
    ],
    correctIndex: 0,
    explanation: {
      en: 'Git is the local distributed version control tool that works fully offline; GitHub is the cloud hosting platform.',
      ne: 'Git कम्प्युटरमा अफलाइन चल्ने भर्सन कन्ट्रोल टूल हो, जबकि GitHub अनलाइन क्लाउड प्लेटफर्म हो।',
    },
  },
  {
    id: 'q2',
    question: {
      en: 'Which command moves edited files into the Staging Area (Index)?',
      ne: 'कुन कमान्डले एडिट गरिएका फाइललाई Staging Area मा राख्छ?',
    },
    options: [
      { en: 'git push', ne: 'git push' },
      { en: 'git add', ne: 'git add' },
      { en: 'git clone', ne: 'git clone' },
      { en: 'git log', ne: 'git log' },
    ],
    correctIndex: 1,
    explanation: {
      en: 'git add stages files before saving them permanently with git commit.',
      ne: '`git commit` गर्नुअघि फाइललाई तयार (Stage) गर्न `git add` प्रयोग गरिन्छ।',
    },
  },
  {
    id: 'q3',
    question: {
      en: 'What is the difference between git fetch and git pull?',
      ne: 'git fetch र git pull बीच मुख्य फरक के हो?',
    },
    options: [
      { en: 'git fetch deletes branches', ne: 'git fetch ले ब्रान्च डिलिट गर्छ' },
      { en: 'git fetch only downloads updates; git pull fetches AND merges', ne: 'git fetch ले डाउनलोड मात्र गर्छ; git pull ले डाउनलोड गरेर मर्ज पनि गर्छ' },
      { en: 'git pull works offline only', ne: 'git pull अफलाइनमा मात्र चल्छ' },
      { en: 'Both do the exact same thing', ne: 'दुवैले एउटै काम गर्छन्' },
    ],
    correctIndex: 1,
    explanation: {
      en: 'git fetch safely downloads remote commits without altering your code; git pull = git fetch + git merge.',
      ne: '`git fetch` ले फाइल नबदली अपडेट तान्छ, तर `git pull` ले तानेर सिधै मर्ज गर्छ।',
    },
  },
  {
    id: 'q4',
    question: {
      en: 'Which undo command is SAFEST for a commit already pushed to a shared main branch?',
      ne: 'टिमको main ब्रान्चमा Push भइसकेको गलत Commit उल्ट्याउन कुन कमान्ड सबैभन्दा सुरक्षित छ?',
    },
    options: [
      { en: 'git reset --hard', ne: 'git reset --hard' },
      { en: 'git revert <hash>', ne: 'git revert <hash>' },
      { en: 'git rm -rf', ne: 'git rm -rf' },
      { en: 'git branch -D', ne: 'git branch -D' },
    ],
    correctIndex: 1,
    explanation: {
      en: 'git revert creates a new commit that undoes the bug without rewriting shared commit history.',
      ne: '`git revert` ले पुरानो इतिहास नबिगारी गल्ती उल्ट्याउने नयाँ कमिट बनाउँछ, त्यसैले यो टिमका लागि सुरक्षित छ।',
    },
  },
  {
    id: 'q5',
    question: {
      en: 'Which command temporarily saves uncommitted changes without making a commit?',
      ne: 'Commit नगरीकन अधुरा परिवर्तन अस्थायी रूपमा सुरक्षित राख्न कुन कमान्ड प्रयोग हुन्छ?',
    },
    options: [
      { en: 'git tag', ne: 'git tag' },
      { en: 'git stash', ne: 'git stash' },
      { en: 'git init', ne: 'git init' },
      { en: 'git remote', ne: 'git remote' },
    ],
    correctIndex: 1,
    explanation: {
      en: 'git stash hides uncommitted edits so you can switch branches cleanly, and git stash pop brings them back.',
      ne: '`git stash` ले अधुरो काम अस्थायी रूपमा थन्क्याउँछ र `git stash pop` ले फेरि फिर्ता ल्याउँछ।',
    },
  },
  {
    id: 'q6',
    question: {
      en: 'What is the purpose of the .gitignore file?',
      ne: '.gitignore फाइलको मुख्य काम के हो?',
    },
    options: [
      { en: 'Delete GitHub account', ne: 'GitHub अकाउन्ट डिलिट गर्ने' },
      { en: 'Tell Git which files/folders (like node_modules, .env) to skip', ne: 'Git ले बेवास्ता गर्नुपर्ने फाइल/फोल्डर (node_modules, .env) तोक्ने' },
      { en: 'Run automatic builds', ne: 'अटोमेटिक बिल्ड चलाउने' },
      { en: 'Rename branches', ne: 'ब्रान्चको नाम बदल्ने' },
    ],
    correctIndex: 1,
    explanation: {
      en: '.gitignore prevents heavy folders (node_modules/) and private secrets (.env) from being tracked or uploaded.',
      ne: '`.gitignore` ले भारी फोल्डर र गोप्य पासवर्ड/API Key फाइलहरू GitHub मा अपलोड हुनबाट जोगाउँछ।',
    },
  },
  {
    id: 'q7',
    question: {
      en: 'Which Git command copies ONLY one specific commit from another branch?',
      ne: 'अर्को ब्रान्चबाट केवल एउटा खास Commit मात्र कपी गर्न कुन कमान्ड प्रयोग हुन्छ?',
    },
    options: [
      { en: 'git cherry-pick <hash>', ne: 'git cherry-pick <hash>' },
      { en: 'git clone', ne: 'git clone' },
      { en: 'git status', ne: 'git status' },
      { en: 'git show', ne: 'git show' },
    ],
    correctIndex: 0,
    explanation: {
      en: 'git cherry-pick applies a single selected commit onto your current branch without merging the entire branch.',
      ne: '`git cherry-pick` ले पूरा ब्रान्च नजोडी केवल एउटा खास Commit मात्र हालको ब्रान्चमा ल्याउँछ।',
    },
  },
  {
    id: 'q8',
    question: {
      en: 'What does a Pull Request (PR) on GitHub do?',
      ne: 'GitHub मा Pull Request (PR) को काम के हो?',
    },
    options: [
      { en: 'Proposes changes for Code Review before merging into a branch', ne: 'मर्ज गर्नुअघि Code Review को लागि परिवर्तन प्रस्ताव गर्ने' },
      { en: 'Installs Git on Windows', ne: 'Windows मा Git इन्स्टल गर्ने' },
      { en: 'Deletes commit history', ne: 'कमिट इतिहास मेटाउने' },
      { en: 'Turns off internet', ne: 'इन्टरनेट बन्द गर्ने' },
    ],
    correctIndex: 0,
    explanation: {
      en: 'PRs let teammates review, discuss, test, and approve code before merging into main.',
      ne: 'PR मार्फत टिमले कोड जाँच (Review) गरेर मात्र मुख्य ब्रान्चमा मर्ज गर्छ।',
    },
  },
  {
    id: 'q9',
    question: {
      en: 'In software coding, what does an API act like?',
      ne: 'कोडिङमा API को काम के जस्तो हुन्छ?',
    },
    options: [
      { en: 'A messenger/waiter connecting Frontend and Backend', ne: 'Frontend र Backend बीच सन्देश ओसारपसार गर्ने हुलाकी/वेटर' },
      { en: 'A computer monitor screen', ne: 'कम्प्युटरको स्क्रिन' },
      { en: 'A printer cable', ne: 'प्रिन्टरको तार' },
      { en: 'A font style', ne: 'अक्षरको डिजाइन' },
    ],
    correctIndex: 0,
    explanation: {
      en: 'An API carries requests from the user interface (Frontend) to the server (Backend) and returns the response.',
      ne: 'API ले Frontend बाट अनुरोध सर्भर (Backend) मा पुर्याउँछ र उत्तर फिर्ता ल्याउँछ।',
    },
  },
  {
    id: 'q10',
    question: {
      en: 'In coding, what is a Loop (for / while) used for?',
      ne: 'कोडिङमा Loop (for / while) किन प्रयोग गरिन्छ?',
    },
    options: [
      { en: 'To repeat a block of code automatically multiple times', ne: 'एउटै काम आफैँ धेरै पटक दोहोर्याउन' },
      { en: 'To shut down the computer', ne: 'कम्प्युटर बन्द गर्न' },
      { en: 'To change screen brightness', ne: 'स्क्रिनको उज्यालो घटाउन' },
      { en: 'To delete a repository', ne: 'रिपोजिटरी मेटाउन' },
    ],
    correctIndex: 0,
    explanation: {
      en: 'Loops automate repetitive tasks like displaying every student or counting from 1 to 100.',
      ne: 'Loop ले दोहोरिने काम (जस्तै १ देखि १०० गन्ने वा सबै विद्यार्थीको सूची देखाउने) स्वतः गर्छ।',
    },
  },
];
