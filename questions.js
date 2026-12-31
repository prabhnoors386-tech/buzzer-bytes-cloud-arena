/* ============================================================================
 * BUZZER & BYTES: CLOUD ARENA — Admin-Only Question Bank (v3)
 * Balanced non-cyclic A/B/C/D keys & equalized option lengths.
 * Dynamically loaded ONLY after ?mode=admin login (or Solo Practice).
 * ============================================================================ */

window.CLOUD_ARENA_DATA = {
  "meta": {
    "eventTitle": "BUZZER & BYTES: CLOUD ARENA",
    "orgName": "AWS Student Builder Group · GNDU",
    "tagline": "Learn Cloud by Solving Real Tech Disasters"
  },
  "round1": {
    "id": "round1",
    "title": "Round 1: Cloud Foundations",
    "shortTitle": "R1: Foundations",
    "type": "mcq_total",
    "defaultMinutes": 20,
    "defaultPoints": 10,
    "description": "12 foundational MCQs on what Cloud Computing actually is. Total round timer · Zero negative marking.",
    "rules": [
      "12 questions · Total shared round timer (20 min default).",
      "No negative marking — attempt every single question!",
      "Once submitted, raw questions lock & clear from device cache."
    ],
    "questions": [
      {
        "id": "r1_q1",
        "topic": "Core Concept",
        "question": "Your college team needs 20 powerful servers for a 2-day hackathon, then zero servers for the rest of the year. Why is Cloud Computing better than buying physical servers?",
        "options": [
          "Cloud servers run offline without requiring active campus internet or DNS routing",
          "Rent servers only for those 2 days and pay strictly for actual usage (Pay-as-you-go)",
          "Physical lab servers cannot execute JavaScript backends or modern web frameworks",
          "Cloud platforms generate your backend API business logic without developer code"
        ],
        "correctIndex": 1,
        "takeaway": "Cloud turns upfront hardware purchase (CapEx) into flexible pay-as-you-go rent (OpEx)."
      },
      {
        "id": "r1_q2",
        "topic": "Elasticity",
        "question": "During result day, traffic jumps from 100 to 25,000 students in 5 minutes, then drops back to 100 by evening. Which cloud capability automatically adds and removes servers to match demand?",
        "options": [
          "Cold Archive Tiering with scheduled weekly snapshots across offline storage",
          "Static DNS Forwarding pointing all incoming traffic to one fixed IP address",
          "Manual Bare-Metal Provisioning handled by university IT administrators",
          "Elasticity / Auto Scaling dynamically adding and removing servers with load"
        ],
        "correctIndex": 3,
        "takeaway": "Elasticity (Auto Scaling) expands capacity during sudden spikes and shrinks back to save money."
      },
      {
        "id": "r1_q3",
        "topic": "Load Balancing",
        "question": "You launch 4 identical backend servers to handle fest registrations. What component sits in front of them to distribute incoming student requests evenly?",
        "options": [
          "A Load Balancer distributing incoming requests evenly across healthy servers",
          "An Object Storage Bucket storing incoming form submissions as static files",
          "A Relational Schema Migration tool running before each student web request",
          "A Client-Side Static Code Compiler bundled inside the student's web browser"
        ],
        "correctIndex": 0,
        "takeaway": "A Load Balancer acts like a traffic controller, routing users only to healthy servers."
      },
      {
        "id": "r1_q4",
        "topic": "Storage",
        "question": "You need to store 10,000 high-resolution event photos, student resume PDFs, and promo videos cheaply and reliably. Which type of cloud storage is built specifically for this?",
        "options": [
          "In-Memory CPU L1 Cache attached directly to a single virtual processor core",
          "Temporary Browser Session Storage saved locally on each student's phone",
          "Object Storage (like Amazon S3) designed for large unstructured files",
          "Public DNS Zone Records hosted inside a domain registrar's control panel"
        ],
        "correctIndex": 2,
        "takeaway": "Object Storage (S3) is ideal for files like photos, PDFs, videos, and backups at massive scale."
      },
      {
        "id": "r1_q5",
        "topic": "Global Speed (CDN)",
        "question": "Your app's servers are in Mumbai, and users in London and New York complain that banners and videos load slowly. What puts cached copies of those files physically closer to users?",
        "options": [
          "Upgrading your Mumbai SQL database disk capacity from 100 GB to 2 TB SSD",
          "A Content Delivery Network (CDN like CloudFront) caching files at global edges",
          "Scheduling an automated restart of the Mumbai backend server every 30 minutes",
          "Switching the entire application protocol from encrypted HTTPS to plain HTTP"
        ],
        "correctIndex": 1,
        "takeaway": "A CDN caches static content at global edge locations near users, slashing load times."
      },
      {
        "id": "r1_q6",
        "topic": "Serverless",
        "question": "Every time a user uploads a profile photo, a tiny piece of code needs to resize it for 1 second—and stay completely idle the rest of the day. What is the most cost-effective model?",
        "options": [
          "Serverless Functions (AWS Lambda) billed strictly per millisecond of execution",
          "Renting a dedicated 64 GB RAM bare-metal virtual server running continuously",
          "Hosting a personal gaming laptop plugged into campus power 24 hours a day",
          "Running a manual desktop batch resizing script every night after midnight"
        ],
        "correctIndex": 0,
        "takeaway": "Serverless runs your code on-demand with zero idle charges and no servers to patch."
      },
      {
        "id": "r1_q7",
        "topic": "High Availability",
        "question": "What is an Availability Zone (AZ) in cloud architecture?",
        "options": [
          "The official business hours when cloud billing support engineers answer tickets",
          "A dedicated campus Wi-Fi router installed inside a university computer lab",
          "A 12-month promotional free-tier billing zone limited to verified student IDs",
          "Isolated data centers with independent power and networking inside one Region"
        ],
        "correctIndex": 3,
        "takeaway": "Spreading your app across multiple Availability Zones keeps it online even if one data center loses power."
      },
      {
        "id": "r1_q8",
        "topic": "Security (IAM)",
        "question": "An intern only needs permission to upload posters into one specific storage folder. Following the 'Principle of Least Privilege', what access should you give them?",
        "options": [
          "Full Root Administrator credentials so the intern never sees permission errors",
          "Your personal admin email and password shared privately over encrypted chat",
          "An IAM role or user scoped strictly to uploading inside that single folder",
          "Public anonymous write access enabled across the entire storage bucket"
        ],
        "correctIndex": 2,
        "takeaway": "Least Privilege means granting only the exact permissions needed for the job—nothing more."
      },
      {
        "id": "r1_q9",
        "topic": "Shared Responsibility",
        "question": "Under the Cloud 'Shared Responsibility Model', which task is typically YOUR responsibility (not the cloud provider's)?",
        "options": [
          "Securing your own application code, user data, and IAM access permissions",
          "Replacing faulty physical hard drives and network cables inside provider racks",
          "Hiring physical security guards and biometric scanners for the data center",
          "Maintaining backup diesel generators and HVAC cooling systems for the building"
        ],
        "correctIndex": 0,
        "takeaway": "The cloud provider secures the physical 'Cloud', while YOU secure what you put 'IN the Cloud'."
      },
      {
        "id": "r1_q10",
        "topic": "Databases",
        "question": "Why do many startups prefer a Managed Database (like Amazon RDS) over installing MySQL manually on a raw virtual server?",
        "options": [
          "Managed databases remove the need to design relational tables or data schemas",
          "Manually installed MySQL servers cannot accept connections from public apps",
          "Managed databases automatically build your responsive frontend HTML and CSS",
          "Automated daily backups, security patching, and managed failover replicas"
        ],
        "correctIndex": 3,
        "takeaway": "Managed services automate boring heavy-lifting (backups, patching, failover) so developers focus on features."
      },
      {
        "id": "r1_q11",
        "topic": "Caching",
        "question": "10,000 students refresh the exact same 'Today's Exam Schedule' page every minute, hammering your database with identical queries. What solves this cleanly?",
        "options": [
          "Deleting older alumni records each week to shrink database disk consumption",
          "An in-memory Cache layer (like Redis) serving repeated reads in milliseconds",
          "Taking the primary database offline for 15 minutes every hour to cool CPU",
          "Increasing the database password length to slow down repetitive read queries"
        ],
        "correctIndex": 1,
        "takeaway": "Caching stores frequently read answers in super-fast memory so the database doesn't do repetitive work."
      },
      {
        "id": "r1_q12",
        "topic": "Cloud Economics",
        "question": "Your team deploys a test server for a class project on Monday and forgets to stop it for 3 months. What happens in the cloud?",
        "options": [
          "Cloud providers automatically waive all charges whenever CPU stays below 10%",
          "The cloud provider permanently deletes your GitHub repository after 30 days",
          "Billing continues for running resources until you stop or terminate them",
          "Your personal laptop battery drains faster while the cloud server runs online"
        ],
        "correctIndex": 2,
        "takeaway": "Cloud billing is like a running tap—always set billing alerts and shut down unused test servers!"
      }
    ]
  },
  "round2": {
    "id": "round2",
    "title": "Round 2: Cloud Case Diagnosis",
    "shortTitle": "R2: Case Diagnosis",
    "type": "case_mcq_penalty",
    "defaultMinutes": 20,
    "defaultPoints": 20,
    "defaultCaseCount": 8,
    "description": "Read real-world tech disasters and diagnose the smartest cloud fix. General timer · 1st mistake VOID · 2nd+ mistake cuts half marks!",
    "rules": [
      "General timer for all cases — manage your team's pace smartly.",
      "Every answer requires a Confirmation Click before locking.",
      "1st Wrong Answer = VOID (0 penalty). 2nd+ Wrong Answer = -50% marks cut!",
      "Unsure? Skipping a case gives 0 pts and does NOT count as a mistake."
    ],
    "questions": [
      {
        "id": "r2_c1",
        "title": "Case 1: The Viral Fest Ticket Meltdown",
        "topic": "Scaling & Caching",
        "scenario": "A university cultural fest launches a free pass website hosted on a single mid-sized cloud server that runs both the website and the database. At 6:00 PM, an influencer shares the link on Instagram Reels. Within 90 seconds, 12,000 students hit the homepage featuring a 6 MB uncompressed poster. The server CPU spikes to 100%, bandwidth chokes, and every visitor sees '502 Bad Gateway'.",
        "question": "Which architectural change fixes BOTH the slow 6 MB poster and the overloaded single server most effectively?",
        "options": [
          "Move the database into a static HTML folder on the same disk and raise HTTP timeouts",
          "Disable HTTPS encryption on the homepage so the server skips TLS handshakes under load",
          "Serve static poster via S3 + CDN; run backend behind a Load Balancer with Auto Scaling",
          "Bundle frontend, backend, and analytics into one larger container with expanded log disks"
        ],
        "correctIndex": 2,
        "takeaway": "Offload heavy static media to S3 + CDN, and scale stateless app servers behind a Load Balancer."
      },
      {
        "id": "r2_c2",
        "title": "Case 2: The ₹1.8 Lakh Weekend Surprise",
        "topic": "Security & Cost",
        "scenario": "On Friday night, a student pushes their hackathon backend project to a public GitHub repository so their teammate can pull it. Inside config.js, they accidentally left their root cloud Access Key and Secret Key. By Monday morning, their billing dashboard shows ₹1.8 Lakh spent spinning up 40 high-end GPU instances across 5 countries mining cryptocurrency.",
        "question": "What is the FIRST immediate action they should take, and what practice would have prevented this?",
        "options": [
          "Revoke leaked keys & terminate rogue GPUs; use env vars, IAM roles, and billing alarms",
          "Edit the GitHub file and force-push; old keys deactivate once hidden from latest branch",
          "Change repository visibility from public to private and wait for billing to reset",
          "Switch the AWS region from Mumbai to Singapore so rogue GPUs lose account access"
        ],
        "correctIndex": 0,
        "takeaway": "Never commit cloud keys to Git! Bots scrape public repos in seconds—revoke keys immediately and use IAM Roles + Billing Alerts."
      },
      {
        "id": "r2_c3",
        "title": "Case 3: The Slow Attendance Photo Uploader",
        "topic": "Asynchronous Queues",
        "scenario": "An event check-in app lets volunteers upload group selfies. When a volunteer taps 'Submit', the web server immediately runs a heavy 12-second AI face-blur and watermark script before sending back a 'Success!' response. Whenever 30 volunteers upload at once, the app freezes and times out before the check-in is even saved.",
        "question": "How should a cloud architect redesign this workflow so check-in feels instant (under 1 second)?",
        "options": [
          "Raise the web server HTTP timeout to 10 minutes so phones wait until blurring ends",
          "Store raw photo binary blobs inside the primary SQL table to skip file storage calls",
          "Put a CDN in front of POST /upload so edge nodes execute the 12-second AI script",
          "Upload photo to S3, enqueue a job in SQS, return 'Success' fast, and process in workers"
        ],
        "correctIndex": 3,
        "takeaway": "Decouple slow work with a Message Queue (SQS) + background workers so users get instant responses."
      },
      {
        "id": "r2_c4",
        "title": "Case 4: The Midnight Power-Cut Wipeout",
        "topic": "High Availability",
        "scenario": "A local pharmacy delivery startup hosts its entire ordering app and database inside a single Availability Zone in Mumbai. One stormy night, an electrical substation issue takes that single data center offline for 3 hours. Even though the cloud provider has two other healthy data centers in Mumbai, the startup stays completely down and loses ₹4 Lakh in orders.",
        "question": "Why did their app go down even though they were 'on the cloud', and how do you fix it?",
        "options": [
          "Their CPU was under-sized; vertical scaling inside the same zone prevents power outages",
          "They ran in a Single AZ; spread app servers + Multi-AZ database replica across 2+ zones",
          "Cloud providers pause non-enterprise apps during storms unless CDN caches POST orders",
          "Their DNS TTL was too short; raising DNS cache time to 48 hours keeps failed zones live"
        ],
        "correctIndex": 1,
        "takeaway": "Simply being 'in the cloud' doesn't auto-prevent outages—you must architect across multiple Availability Zones (Multi-AZ)."
      },
      {
        "id": "r2_c5",
        "title": "Case 5: The Open Student Records Bucket",
        "topic": "Data Privacy & Access",
        "scenario": "A campus placement portal stores 2,400 student resumes and mark-sheet PDFs in a cloud storage bucket. To make downloading easy during testing, a developer set the entire bucket to 'Public Read'. Two weeks later, a Google search exposes direct links to every student's phone number and grades to the entire internet.",
        "question": "What is the secure cloud way to let ONLY logged-in recruiters download a specific student's resume?",
        "options": [
          "Keep the bucket private and generate 5-minute Pre-Signed URLs after verifying login",
          "Keep the bucket public, add robots.txt, and rename PDFs with random 12-char strings",
          "Move all student PDFs into a public GitHub repo so recruiters clone them over HTTPS",
          "Enable public read access during daytime hours and toggle the bucket private at night"
        ],
        "correctIndex": 0,
        "takeaway": "Keep storage buckets private by default and serve authorized downloads using time-limited Pre-Signed URLs."
      },
      {
        "id": "r2_c6",
        "title": "Case 6: The 3 AM Idle Server Drain",
        "topic": "Serverless & Cost Optimization",
        "scenario": "A college club built a certificate generator used heavily on the last day of each month (about 400 certificates in 2 hours) and almost zero times on the other 29 days. Currently they pay for two medium EC2 servers running 24/7, wasting 98% of their monthly cloud budget on completely empty CPU cycles.",
        "question": "Which cloud architecture slashes their monthly bill by over 90% without hurting speed on event day?",
        "options": [
          "Upgrade to two dedicated GPU servers running 24/7 so certificates render twice as fast",
          "Keep both EC2 servers online all month and attach a Multi-AZ SQL database for logs",
          "Host frontend on S3/CloudFront and move certificate rendering to Serverless (Lambda)",
          "Migrate the backend to an always-on 3-node Kubernetes cluster for balanced idle load"
        ],
        "correctIndex": 2,
        "takeaway": "Bursty, occasional workloads belong on Serverless + Static Hosting—zero traffic means near-zero cost."
      },
      {
        "id": "r2_c7",
        "title": "Case 7: The Repeated Leaderboard Freeze",
        "topic": "Database Caching",
        "scenario": "During a live coding contest, 3,000 students keep a real-time leaderboard tab open that refreshes every 5 seconds. Every refresh triggers a heavy SQL 'JOIN + SORT' query across 80,000 submission rows. Within 10 minutes, the database locks up so badly that nobody can even submit new code.",
        "question": "What is the cleanest fix that protects the database while keeping the leaderboard super fast?",
        "options": [
          "Move the live SQL submission tables into Glacier Archive to reduce active query load",
          "Compute leaderboard periodically and cache it in Redis so 3,000 readers hit RAM, not SQL",
          "Run the heavy SQL JOIN inside an AWS Lambda every 5 seconds per connected student",
          "Store all 80,000 submission rows in each student's localStorage to rank client-side"
        ],
        "correctIndex": 1,
        "takeaway": "Never let thousands of identical read queries hammer your primary database—put a fast Cache in front of read-heavy views."
      },
      {
        "id": "r2_c8",
        "title": "Case 8: The 'Works on My Laptop' Deployment Disaster",
        "topic": "Containers & CI/CD",
        "scenario": "Four teammates build a campus cab-sharing app. On Developer A's Mac it runs Node 20; on Developer B's Windows laptop it runs Node 16; on the production cloud server an older library crashes the payment route right before the demo. Every manual FTP upload breaks something new.",
        "question": "Which cloud-native practice guarantees the app runs identically everywhere and deploys cleanly?",
        "options": [
          "Upload raw backend source files into an S3 bucket and point DNS straight at the folder",
          "Give all four developers shared SSH root access to edit live production files directly",
          "Delete dependency lockfiles so the production server always fetches newest libraries",
          "Package app + exact dependencies in Docker containers and automate rollout via CI/CD"
        ],
        "correctIndex": 3,
        "takeaway": "Containers bundle code + runtime together, and CI/CD automates safe, repeatable deployments."
      }
    ]
  },
  "round3": {
    "id": "round3",
    "title": "Round 3: Think Like a Cloud Architect",
    "shortTitle": "R3: Short Answers",
    "type": "short_answer_dedicated",
    "defaultMinutesPerQ": 3,
    "defaultPoints": 20,
    "bestOfCount": 4,
    "description": "5 real scenarios · Dedicated timer per question · Type a crisp 1–2 line cloud fix. Best 4 of 5 scores automatically count!",
    "rules": [
      "5 short scenarios — dedicated timer for each question.",
      "Write clear, practical cloud reasoning (buzzwords alone aren't enough—explain WHY!).",
      "Best 4 of 5 questions automatically count (your lowest score is dropped)."
    ],
    "questions": [
      {
        "id": "r3_q1",
        "title": "Prompt 1: Result Day Traffic Tsunami",
        "topic": "Architecture & Scaling",
        "scenario": "At 10:00 AM sharp, 50,000 GNDU students open the result portal simultaneously to view a simple marks PDF and roll-number lookup. Right now it runs on 1 server + 1 database.",
        "prompt": "Name 2–3 cloud components you would add (and why) so the portal stays fast and doesn't crash.",
        "modelAnswer": "Store result PDFs/static pages in Object Storage (S3) behind a CDN (CloudFront) to absorb traffic at the edge; put backend servers behind a Load Balancer with Auto Scaling; add a Cache (Redis) or fast NoSQL (DynamoDB) in front of the database for repeated roll-number lookups.",
        "keywords": [
          "cdn",
          "cloudfront",
          "s3",
          "load balancer",
          "elb",
          "auto scaling",
          "autoscale",
          "cache",
          "redis",
          "dynamodb",
          "queue",
          "sqs"
        ],
        "takeaway": "Combine CDN/S3 for static load + Load Balancer & Auto Scaling for compute + Cache for database protection."
      },
      {
        "id": "r3_q2",
        "title": "Prompt 2: The Leaky Startup Repo",
        "topic": "Cloud Security",
        "scenario": "A startup discovers their database password and AWS admin keys were pushed to a public repo 10 minutes ago.",
        "prompt": "List the exact 2–3 steps you take right now to stop damage and prevent it from ever happening again.",
        "modelAnswer": "1) Immediately revoke/rotate the leaked keys and database passwords (just deleting the commit isn't enough). 2) Check billing/CloudTrail logs for unauthorized instances and terminate them. 3) Prevent recurrence using environment variables / Secrets Manager, .gitignore, IAM least-privilege roles, and billing alerts.",
        "keywords": [
          "revoke",
          "rotate",
          "delete key",
          "secrets",
          "env",
          "environment",
          "gitignore",
          "iam",
          "least privilege",
          "billing",
          "audit",
          "cloudtrail",
          "terminate"
        ],
        "takeaway": "Git history is forever—always rotate leaked secrets immediately and keep credentials out of source code."
      },
      {
        "id": "r3_q3",
        "title": "Prompt 3: Midnight Food Delivery App Bill",
        "topic": "Cost Optimization",
        "scenario": "A hostel late-night snacks app gets 95% of its orders between 9 PM and 2 AM, and almost zero traffic during daytime. Yet they pay full price for 6 large servers running 24 hours a day.",
        "prompt": "How do you cut their cloud bill dramatically without making the app slow at 11 PM?",
        "modelAnswer": "Use Auto Scaling (scheduled or demand-based) to scale down to 1 small server during daytime and scale up at 9 PM—OR move the order API to Serverless (AWS Lambda + API Gateway) so they pay literally ₹0 when nobody is ordering.",
        "keywords": [
          "auto scaling",
          "autoscale",
          "scale down",
          "schedule",
          "serverless",
          "lambda",
          "pay as you go",
          "spot",
          "idle",
          "turn off",
          "stop"
        ],
        "takeaway": "Match spending to real demand using Auto Scaling schedules or Serverless functions."
      },
      {
        "id": "r3_q4",
        "title": "Prompt 4: The Broken Video Course Platform",
        "topic": "Storage & Global Delivery",
        "scenario": "An ed-tech student builds a coding course site and saves 500 GB of HD lecture videos directly on the same server disk that runs the Node.js login API. The disk fills up, the login API crashes, and buffering is terrible across India.",
        "prompt": "What went wrong with storing videos on the app server, and how should you fix it in the cloud?",
        "modelAnswer": "App servers shouldn't hold heavy media—filling the disk crashes the OS/API and burns server bandwidth. Move videos to Object Storage (Amazon S3) and stream them through a CDN (CloudFront) so the app server stays lightweight and videos stream smoothly from nearby edge servers.",
        "keywords": [
          "s3",
          "object storage",
          "cdn",
          "cloudfront",
          "separate",
          "decouple",
          "edge",
          "bandwidth",
          "disk",
          "static"
        ],
        "takeaway": "Keep app servers stateless—store user media in Object Storage (S3) and deliver globally via CDN."
      },
      {
        "id": "r3_q5",
        "title": "Prompt 5: The 'Zero-Downtime' Backup Plan",
        "topic": "Reliability & Backups",
        "scenario": "A student-run freelance invoicing app runs its only database on a single virtual machine with no automated backups. One bad SQL update accidentally wipes the 'invoices' table.",
        "prompt": "What 2 cloud safeguards should have been enabled so they could recover within minutes?",
        "modelAnswer": "Use a Managed Database (like RDS) with Automated Daily Backups + Point-in-Time Recovery (PITR) to rewind to the exact minute before the bad query, plus Multi-AZ replication and strict IAM/database permissions (read-only replicas or staging testing before production).",
        "keywords": [
          "backup",
          "snapshot",
          "point-in-time",
          "pitr",
          "rds",
          "managed",
          "multi-az",
          "replica",
          "restore",
          "recovery",
          "rollback",
          "staging"
        ],
        "takeaway": "Automated backups + Point-in-Time Recovery turn fatal human errors into a 5-minute rewind."
      }
    ]
  },
  "round4": {
    "id": "round4",
    "title": "Round 4: Silent Crisis Finale",
    "shortTitle": "R4: Crisis Finale",
    "type": "role_split_finale",
    "defaultMinutesPerTrack": 8,
    "maxTeamPoints": 100,
    "storyTitle": "LAUNCH DAY CRISIS: CampusKart",
    "storyBrief": "Your team built CampusKart — a student marketplace & fest pass platform at GNDU. Today is launch day, traffic just exploded 20x, media is lagging, suspicious login attempts just hit your API, and your cloud bill is climbing fast. NO TALKING! Each teammate handles a distinct role privately on their own phone.",
    "rules": [
      "NO TALKING once the crisis begins — each teammate takes a unique role.",
      "4-member teams: each member locks 1 of the 4 Specialist Tracks.",
      "3-member teams choose: Mode 3B (Pick 3 of 4 Specialist Tracks, normalized to 100 pts) OR Mode 3C (3 Combined Overview Tracks).",
      "Dedicated timer per track · Read your 30-second Role Primer before answering!"
    ],
    "specialistTracks": [
      {
        "id": "compute",
        "name": "Traffic & Crash Fighter",
        "pillar": "Compute & Scaling",
        "color": "#0077FF",
        "primer": [
          "Vertical scaling = bigger machine (has a ceiling & downtime). Horizontal scaling = more machines behind a Load Balancer.",
          "Health checks automatically kick unhealthy servers out of traffic rotation.",
          "Queues (SQS) smooth sudden spikes so checkout APIs don't crash."
        ],
        "questions": [
          {
            "id": "r4_sp_c1",
            "question": "CampusKart's checkout server hits 98% CPU. Your co-founder suggests upgrading from 4 GB RAM to 8 GB RAM, which requires a 3-minute reboot right in the middle of peak sales. What is the smarter cloud move?",
            "options": [
              "Reboot into the larger server immediately and show a static maintenance page",
              "Move checkout API calculations into browser cookies so servers receive totals",
              "Attach a larger S3 bucket to the server so excess CPU load spills into storage",
              "Horizontally scale stateless servers behind a Load Balancer with Auto Scaling"
            ],
            "correctIndex": 3,
            "takeaway": "Horizontal Auto Scaling behind a Load Balancer absorbs spikes without reboot downtime."
          },
          {
            "id": "r4_sp_c2",
            "question": "One of your 4 running CampusKart web servers freezes due to a memory leak, returning errors to 25% of students. How does a properly configured Load Balancer handle this automatically?",
            "options": [
              "It pauses all four servers simultaneously until an engineer clears RAM via SSH",
              "Health Checks stop routing to the broken server while Auto Scaling replaces it",
              "It doubles traffic to the frozen server to flush stalled TCP sockets automatically",
              "It caches failed HTTP 500 error pages at CDN edge nodes to shield the backend"
            ],
            "correctIndex": 1,
            "takeaway": "Load Balancer Health Checks + Auto Scaling give apps self-healing resilience."
          },
          {
            "id": "r4_sp_c3",
            "question": "Right after checkout, CampusKart generates a PDF ticket and sends a confirmation email. Traffic surges 15x and the slow email server stalls checkout completely. How do you fix it?",
            "options": [
              "Place an SQS Queue between checkout and the email/PDF worker for async delivery",
              "Raise the frontend HTTP request timeout to 5 minutes so checkout waits patiently",
              "Store PDF tickets inside Redis RAM forever and skip sending emails under load",
              "Run the SMTP email daemon inside the database process to eliminate network hops"
            ],
            "correctIndex": 0,
            "takeaway": "Asynchronous queues keep critical checkout paths fast even when downstream tasks slow down."
          }
        ]
      },
      {
        "id": "data",
        "name": "Data & Media Keeper",
        "pillar": "Storage, DB & CDN",
        "color": "#9B51E0",
        "primer": [
          "Object Storage (S3) + CDN (CloudFront) handles product images & static files effortlessly.",
          "Caching (Redis) absorbs repetitive reads like trending listings.",
          "Multi-AZ + Read Replicas protect your database from crashes and read overload."
        ],
        "questions": [
          {
            "id": "r4_sp_d1",
            "question": "Students upload 5,000 textbook photos on CampusKart. Currently those images are saved on Server #1's local hard drive—so when Server #2 handles a request, the photos appear broken! Why?",
            "options": [
              "Server #2 uses a newer HTTP version that blocks JPEG rendering across instances",
              "Load Balancers strip image attachments whenever traffic crosses 1,000 req/min",
              "Local disks aren't shared across servers; store uploads in Object Storage (S3)",
              "Mobile browsers erase image URLs whenever students switch from Wi-Fi to 5G"
            ],
            "correctIndex": 2,
            "takeaway": "Never store user uploads on a single server's local disk—centralize them in Object Storage (S3)."
          },
          {
            "id": "r4_sp_d2",
            "question": "Every user opening the CampusKart home screen queries the database for the 'Top 20 Trending Campus Deals'. That single read query is consuming 80% of your database CPU.",
            "options": [
              "Cache the Top 20 list in Redis for 60s so thousands read memory instead of DB",
              "Move the Top 20 SQL table into Amazon Glacier archive to skip primary SSD disks",
              "Require every student to re-verify MFA before viewing the public trending page",
              "Execute two identical SQL queries back-to-back so the query planner warms up"
            ],
            "correctIndex": 0,
            "takeaway": "Short-TTL in-memory caching removes massive read pressure from databases."
          },
          {
            "id": "r4_sp_d3",
            "question": "Your primary relational database is struggling because analytics dashboards and student browsing are generating 10x more READs than WRITEs. What database feature helps immediately?",
            "options": [
              "Turn off automated daily snapshots and binary logs to free disk write capacity",
              "Merge all product, user, and order tables into one unindexed JSON file on disk",
              "Disable connection pooling so every student opens an isolated TCP database link",
              "Add a Read Replica to offload browsing & analytics while primary handles writes"
            ],
            "correctIndex": 3,
            "takeaway": "Read Replicas scale read-heavy workloads cleanly without choking order writes."
          }
        ]
      },
      {
        "id": "security",
        "name": "Security Guard",
        "pillar": "IAM, Network & Privacy",
        "color": "#FF3B8B",
        "primer": [
          "Databases belong in Private Subnets—never exposed directly to the public internet.",
          "HTTPS (TLS) encrypts data in transit; IAM Least Privilege limits blast radius.",
          "WAF / Rate Limiting blocks bots and brute-force attacks before they hit your app."
        ],
        "questions": [
          {
            "id": "r4_sp_s1",
            "question": "During a security audit of CampusKart, you notice the production database has a Public IP open to 0.0.0.0/0 so developers can connect from cafe Wi-Fi. Why is this dangerous and what's the fix?",
            "options": [
              "Keep the database public on 0.0.0.0/0 but move port 5432 to 5439 for stealth",
              "Move DB into a Private Subnet allowing traffic ONLY from app Security Groups",
              "Leave the public IP open as long as the database password uses 10 characters",
              "Disable TLS encryption on database links so firewalls inspect packets faster"
            ],
            "correctIndex": 1,
            "takeaway": "Always isolate databases in Private Subnets with strict Security Group rules."
          },
          {
            "id": "r4_sp_s2",
            "question": "A bot script starts hammering CampusKart's /login and /coupon endpoints 2,000 times per second to guess student passwords and promo codes. What cloud shield stops this at the edge?",
            "options": [
              "Vertically scale your SQL database so it answers all 2,000 bot requests faster",
              "Cache the /login POST response inside CloudFront CDN to share one session token",
              "Enable a Web Application Firewall (WAF) with Rate Limiting at the network edge",
              "Move the login form into a public S3 bucket so backend servers stop seeing logins"
            ],
            "correctIndex": 2,
            "takeaway": "WAF + Rate Limiting drops malicious bot floods before they exhaust your servers or bill."
          },
          {
            "id": "r4_sp_s3",
            "question": "A volunteer helping manage CampusKart banners needs access to view analytics dashboards only. Which IAM setup is safest?",
            "options": [
              "Create an individual read-only analytics IAM user/role with MFA enabled",
              "Share the root account email and password so volunteers never hit access errors",
              "Assign full AdministratorAccess to a shared login and ask them to avoid billing",
              "Make the internal analytics dashboard completely public via an unlisted URL"
            ],
            "correctIndex": 0,
            "takeaway": "Individual IAM identities + Least Privilege + MFA keep every account auditable and safe."
          }
        ]
      },
      {
        "id": "cost",
        "name": "Budget & Smart Ops",
        "pillar": "Cost, Serverless & Monitoring",
        "color": "#FF6B00",
        "primer": [
          "Serverless (Lambda) eliminates paying for idle servers on bursty tasks.",
          "CloudWatch Alarms + Metrics alert you BEFORE users complain or bills explode.",
          "Lifecycle rules automatically move old files to ultra-cheap Archive (Glacier) storage."
        ],
        "questions": [
          {
            "id": "r4_sp_o1",
            "question": "CampusKart's image-thumbnail generator runs only when a student lists a new item (about 50 times/day), yet it's sitting on a dedicated server costing ₹4,500/month. How do you slash that cost?",
            "options": [
              "Purchase a 3-year reserved bare-metal host so hourly rates drop slightly at idle",
              "Add a Load Balancer in front of the thumbnail server to spread those 50 jobs",
              "Move thumbnail resizing to an S3-triggered Serverless Lambda (pay per resize)",
              "Keep the server running 24/7 but disable CloudWatch error logs to save storage"
            ],
            "correctIndex": 2,
            "takeaway": "Event-driven Serverless (S3 → Lambda) is built for occasional background triggers at tiny cost."
          },
          {
            "id": "r4_sp_o2",
            "question": "How do you make sure CampusKart NEVER gets hit by a surprise ₹50,000 cloud bill while you're busy with semester exams?",
            "options": [
              "Wait for the monthly PDF invoice email at cycle end before reviewing usage",
              "Keep unused EC2 servers stopped while leaving 5 TB of high-IOPS SSD attached",
              "Disable IAM audit logs and CloudWatch metrics so monitoring uses zero credits",
              "Configure automated Cloud Budget & Billing Alarms at 50%, 80%, and 100% caps"
            ],
            "correctIndex": 3,
            "takeaway": "Always configure automated Budget Alarms on day one of any cloud project."
          },
          {
            "id": "r4_sp_o3",
            "question": "CampusKart must keep old payment receipts for 3 years for club auditing, even though nobody opens receipts older than 30 days. What storage trick saves up to 80%?",
            "options": [
              "Keep all 3 years of receipts inside Redis RAM so auditors open them in 1 ms",
              "Set an S3 Lifecycle Policy moving >30-day receipts to Glacier Archive storage",
              "Duplicate all old receipt PDFs onto every web server's root EBS disk locally",
              "Delete all receipts after 30 days and keep only a phone screenshot for audits"
            ],
            "correctIndex": 1,
            "takeaway": "Storage Lifecycle Policies automatically move cold data to ultra-low-cost archive tiers."
          }
        ]
      }
    ],
    "overviewTracks": [
      {
        "id": "speed_scale",
        "name": "Speed & Scale Lead",
        "pillar": "Compute, Scaling & CDN",
        "color": "#0077FF",
        "primer": [
          "Horizontal Auto Scaling + Load Balancers keep traffic flowing without reboot downtime.",
          "S3 + CDN (CloudFront) delivers heavy images and static pages near the user.",
          "Queues (SQS) decouple slow background jobs from fast user clicks."
        ],
        "questions": [
          {
            "id": "r4_ov_s1",
            "question": "CampusKart's single web server hits 100% CPU at launch. What gives zero-downtime capacity growth as traffic rises and falls?",
            "options": [
              "Manually rebooting into a bigger server type whenever CPU crosses 90%",
              "Stateless servers behind a Load Balancer with Auto Scaling enabled",
              "Attaching a larger S3 Object Storage bucket directly to the server CPU",
              "Raising browser HTTP timeout limits from 30 seconds up to 5 minutes"
            ],
            "correctIndex": 1,
            "takeaway": "Load Balancers + Auto Scaling handle unpredictable traffic spikes automatically."
          },
          {
            "id": "r4_ov_s2",
            "question": "Product photos load slowly because every student downloads 5 MB files directly from a single origin server in Mumbai. What fixes this?",
            "options": [
              "Increasing primary relational SQL database RAM from 4 GB to 32 GB",
              "Switching the entire marketplace from encrypted HTTPS to plain HTTP",
              "Disabling browser caching headers across all product image routes",
              "Store product images in S3 and deliver globally via CloudFront CDN"
            ],
            "correctIndex": 3,
            "takeaway": "S3 + CDN offloads heavy media from your servers and speeds up page loads everywhere."
          },
          {
            "id": "r4_ov_s3",
            "question": "Checkout freezes for 10 seconds because generating a PDF ticket and sending email happens before the 'Order Confirmed' screen appears. Best cloud fix?",
            "options": [
              "Store PDF tickets in browser cookies and skip server-side verification",
              "Run the SMTP email daemon inside the relational database container",
              "Queue PDF/email jobs in SQS so background workers process them async",
              "Ask students not to close their browser tab for 2 minutes after Pay"
            ],
            "correctIndex": 2,
            "takeaway": "Queues separate fast user-facing actions from slower background processing."
          },
          {
            "id": "r4_ov_s4",
            "question": "One of 4 CampusKart app servers freezes unexpectedly. How do you ensure students never see errors from that broken machine?",
            "options": [
              "Configure Load Balancer Health Checks to drop unhealthy servers auto",
              "Assign a teammate to SSH into all 4 servers manually every 5 minutes",
              "Schedule a cron job that reboots all 4 production servers every hour",
              "Remove the Load Balancer and point DNS straight at Server #1's IP"
            ],
            "correctIndex": 0,
            "takeaway": "Automated Health Checks isolate unhealthy servers before users notice."
          }
        ]
      },
      {
        "id": "data_security",
        "name": "Data & Security Lead",
        "pillar": "Databases, Privacy & IAM",
        "color": "#9B51E0",
        "primer": [
          "Cache repeated reads (Redis) and keep databases in Private Subnets.",
          "Never make private user files public—use short-lived Pre-Signed URLs.",
          "Use IAM Least Privilege + WAF Rate Limiting against bots and leaks."
        ],
        "questions": [
          {
            "id": "r4_ov_d1",
            "question": "3,000 students keep refreshing 'Top Trending Deals', causing 85% database CPU usage with identical queries. Best fix?",
            "options": [
              "Archive the Trending table into Glacier cold storage during launch",
              "Make the database public so students query deals from browser JS",
              "Disable database indexes on the Deals table so writes run faster",
              "Put an in-memory Cache (Redis) in front of the DB for trending reads"
            ],
            "correctIndex": 3,
            "takeaway": "Caching eliminates repetitive read spikes on your primary database."
          },
          {
            "id": "r4_ov_d2",
            "question": "Your CampusKart database currently has a public IP open to 0.0.0.0/0. What is the secure cloud network setup?",
            "options": [
              "Move DB to a Private Subnet allowing only the backend Security Group",
              "Keep it public on 0.0.0.0/0 but change port 5432 to 5444 for stealth",
              "Leave the public IP enabled as long as the password has 10 chars",
              "Turn off TLS encryption so firewalls inspect SQL queries faster"
            ],
            "correctIndex": 0,
            "takeaway": "Databases should live in Private Subnets unreachable from the open internet."
          },
          {
            "id": "r4_ov_d3",
            "question": "A bot floods your /login endpoint 2,000 times per second trying to hijack student accounts. What blocks it before hitting your app?",
            "options": [
              "Upgrade your S3 storage bucket tier to Intelligent-Tiering mode",
              "Enable a Web Application Firewall (WAF) with Rate Limiting at edge",
              "Add a Read Replica to your SQL database for faster login queries",
              "Enable public read access across your static frontend asset bucket"
            ],
            "correctIndex": 1,
            "takeaway": "WAF + Rate Limiting shields login and checkout routes from automated abuse."
          },
          {
            "id": "r4_ov_d4",
            "question": "An intern only needs to view event analytics reports—never delete servers or see user passwords. What IAM principle applies?",
            "options": [
              "Sharing the single Root Administrator password across core team",
              "Granting temporary Full AdministratorAccess with verbal reminders",
              "Principle of Least Privilege (dedicated read-only IAM role + MFA)",
              "Disabling IAM authentication on internal dashboards for speed"
            ],
            "correctIndex": 2,
            "takeaway": "Grant minimum required permissions via dedicated IAM roles with MFA."
          }
        ]
      },
      {
        "id": "cost_reliability",
        "name": "Cost & Reliability Lead",
        "pillar": "Serverless, Backups & Budgets",
        "color": "#FF6B00",
        "primer": [
          "Serverless (Lambda) eliminates idle bills for occasional tasks.",
          "Multi-AZ + Automated Backups protect against data-center outages & bad queries.",
          "Budget Alarms + S3 Lifecycle Policies keep student startup bills tiny."
        ],
        "questions": [
          {
            "id": "r4_ov_c1",
            "question": "CampusKart runs a thumbnail resizer only ~50 times a day, yet pays ₹4,500/month for an always-on server. What cuts this cost to near zero?",
            "options": [
              "Switch to an event-driven Serverless Function (Lambda) on S3 upload",
              "Add a second always-on EC2 server behind a Load Balancer for 50 jobs",
              "Disable CloudWatch metrics while keeping the dedicated server 24/7",
              "Move the thumbnail script onto a Multi-AZ relational database host"
            ],
            "correctIndex": 0,
            "takeaway": "Serverless charges only for actual milliseconds of execution—ideal for sporadic tasks."
          },
          {
            "id": "r4_ov_c2",
            "question": "One data center in Mumbai loses power for 2 hours. How do you ensure CampusKart stays live with zero panic?",
            "options": [
              "Vertically scale the single Mumbai server to 64 GB in the same AZ",
              "Increase DNS cache TTL to 48 hours so browsers retry the offline IP",
              "Deploy across multiple Availability Zones (Multi-AZ) with failover",
              "Store all live order tables exclusively inside browser localStorage"
            ],
            "correctIndex": 2,
            "takeaway": "Multi-AZ deployment keeps your app running seamlessly through single data-center failures."
          },
          {
            "id": "r4_ov_c3",
            "question": "A buggy script accidentally deletes today's order rows at 2:15 PM. Which managed database feature lets you restore to 2:14 PM?",
            "options": [
              "Adding a global CloudFront CDN edge node in front of the checkout API",
              "Enabling horizontal Auto Scaling on the frontend web server tier",
              "Switching the object storage bucket policy from public to private",
              "Automated Backups with Point-in-Time Recovery (PITR) on managed DB"
            ],
            "correctIndex": 3,
            "takeaway": "Point-in-Time Recovery lets you rewind a managed database to the exact minute before an accident."
          },
          {
            "id": "r4_ov_c4",
            "question": "How do you store 3 years of old audit receipts cheaply AND avoid surprise monthly cloud bills?",
            "options": [
              "Keep all 3 years of receipts in Redis RAM and check yearly bills",
              "S3 Lifecycle to Glacier Archive + automated Cloud Budget Alarms",
              "Attach a 5 TB SSD volume to a stopped EC2 server without alarms",
              "Delete all audit logs every night and keep only browser history"
            ],
            "correctIndex": 1,
            "takeaway": "Lifecycle archiving + Budget Alarms keep cloud costs predictable and lean."
          }
        ]
      }
    ]
  }
};
