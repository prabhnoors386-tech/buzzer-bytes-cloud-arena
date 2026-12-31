/* ============================================================================
 * BUZZER & BYTES: CLOUD ARENA — Admin-Only Question Bank (Balanced A/B/C/D)
 * Dynamically loaded ONLY in ?mode=admin (or when ALLOW_SOLO_PRACTICE=true).
 * Players NEVER download this file during a live event!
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
          "Pay-as-you-go server rental for just 2 days",
          "Cloud servers run completely offline without needing any active campus internet or DNS",
          "Physical university lab servers cannot run JavaScript or modern web frameworks",
          "Cloud platforms automatically write your backend API logic without developer code"
        ],
        "correctIndex": 0,
        "takeaway": "Cloud turns upfront hardware purchase (CapEx) into flexible pay-as-you-go rent (OpEx)."
      },
      {
        "id": "r1_q2",
        "topic": "Elasticity",
        "question": "During result day, traffic jumps from 100 to 25,000 students in 5 minutes, then drops back to 100 by evening. Which cloud capability automatically adds and removes servers to match demand?",
        "options": [
          "Cold Archive Tiering with automated weekly snapshots stored across offline tape drives",
          "Static DNS Forwarding across single-host servers",
          "Manual Bare-Metal Provisioning by campus IT staff",
          "Elasticity / Auto Scaling"
        ],
        "correctIndex": 3,
        "takeaway": "Elasticity (Auto Scaling) expands capacity during sudden spikes and shrinks back to save money."
      },
      {
        "id": "r1_q3",
        "topic": "Load Balancing",
        "question": "You launch 4 identical backend servers to handle fest registrations. What component sits in front of them to distribute incoming student requests evenly?",
        "options": [
          "An Object Storage Bucket for static uploads",
          "A Load Balancer",
          "A Relational Database Schema Migration utility running before every incoming web request",
          "A Static Code Compiler running on the browser"
        ],
        "correctIndex": 1,
        "takeaway": "A Load Balancer acts like a traffic controller, routing users only to healthy servers."
      },
      {
        "id": "r1_q4",
        "topic": "Storage",
        "question": "You need to store 10,000 high-resolution event photos, student resume PDFs, and promo videos cheaply and reliably. Which type of cloud storage is built specifically for this?",
        "options": [
          "In-Memory CPU L1 Cache attached directly to a single virtual machine processor core",
          "Temporary Browser Session Storage on student phones",
          "Object Storage (like Amazon S3)",
          "DNS Zone Records managed by a domain registrar"
        ],
        "correctIndex": 2,
        "takeaway": "Object Storage (S3) is ideal for files like photos, PDFs, videos, and backups at massive scale."
      },
      {
        "id": "r1_q5",
        "topic": "Global Speed (CDN)",
        "question": "Your app's servers are in Mumbai, and users in London and New York complain that banners and videos load slowly. What puts cached copies of those files physically closer to users?",
        "options": [
          "Upgrading your Mumbai SQL database storage capacity from 100 GB to 2 TB of SSD space",
          "Restarting the Mumbai backend container every 30 minutes",
          "Switching the website protocol from encrypted HTTPS to plain HTTP",
          "A Content Delivery Network (CDN like CloudFront)"
        ],
        "correctIndex": 3,
        "takeaway": "A CDN caches static content at global edge locations near users, slashing load times."
      },
      {
        "id": "r1_q6",
        "topic": "Serverless",
        "question": "Every time a user uploads a profile photo, a tiny piece of code needs to resize it for 1 second—and stay completely idle the rest of the day. What is the most cost-effective model?",
        "options": [
          "Serverless Functions (AWS Lambda)",
          "Renting a dedicated 64 GB RAM bare-metal virtual server running continuously 24 hours a day",
          "Hosting a personal gaming laptop plugged in continuously at home",
          "Running a manual desktop batch script every night at midnight"
        ],
        "correctIndex": 0,
        "takeaway": "Serverless runs your code on-demand with zero idle charges and no servers to patch."
      },
      {
        "id": "r1_q7",
        "topic": "High Availability",
        "question": "What is an Availability Zone (AZ) in cloud architecture?",
        "options": [
          "The official business hours when cloud billing support answers tickets",
          "Isolated data centers with independent power & network inside a Region",
          "A dedicated Wi-Fi access point installed inside a university computer lab",
          "A promotional 12-month free-tier billing zone reserved strictly for verified university student accounts"
        ],
        "correctIndex": 1,
        "takeaway": "Spreading your app across multiple Availability Zones keeps it online even if one data center loses power."
      },
      {
        "id": "r1_q8",
        "topic": "Security (IAM)",
        "question": "An intern only needs permission to upload posters into one specific storage folder. Following the 'Principle of Least Privilege', what access should you give them?",
        "options": [
          "Full Root Administrator credentials so the intern never encounters permission denied errors",
          "Your personal admin login password shared over an encrypted chat",
          "An IAM role scoped strictly to that single folder",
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
          "Replacing faulty physical hard drives and network switches inside the cloud provider's racks",
          "Hiring physical security guards and biometric locks for the data center",
          "Maintaining backup diesel generators and cooling systems for the building",
          "Your app code, user data, and IAM permissions"
        ],
        "correctIndex": 3,
        "takeaway": "The cloud provider secures the physical 'Cloud', while YOU secure what you put 'IN the Cloud'."
      },
      {
        "id": "r1_q10",
        "topic": "Databases",
        "question": "Why do many startups prefer a Managed Database (like Amazon RDS) over installing MySQL manually on a raw virtual server?",
        "options": [
          "Automated backups, security patches, and failover",
          "Managed databases eliminate the need to design tables or store structured rows",
          "Manually installed MySQL servers cannot connect to public web applications",
          "Managed databases automatically generate responsive frontend HTML, CSS, and mobile layouts"
        ],
        "correctIndex": 0,
        "takeaway": "Managed services automate boring heavy-lifting (backups, patching, failover) so developers focus on features."
      },
      {
        "id": "r1_q11",
        "topic": "Caching",
        "question": "10,000 students refresh the exact same 'Today's Exam Schedule' page every minute, hammering your database with identical queries. What solves this cleanly?",
        "options": [
          "Deleting older alumni records to shrink total database disk usage",
          "An in-memory Cache layer (like Redis)",
          "Taking the primary database offline for 15 minutes every hour so server CPU temperatures drop",
          "Increasing the database password length to block repetitive read requests"
        ],
        "correctIndex": 1,
        "takeaway": "Caching stores frequently read answers in super-fast memory so the database doesn't do repetitive work."
      },
      {
        "id": "r1_q12",
        "topic": "Cloud Economics",
        "question": "Your team deploys a test server for a class project on Monday and forgets to stop it for 3 months. What happens in the cloud?",
        "options": [
          "Cloud providers automatically waive all compute charges whenever average CPU stays below 10%",
          "The cloud provider permanently deletes your GitHub repository after 30 days",
          "Billing continues until you stop or terminate it",
          "Your personal laptop battery drains faster because the cloud server stays linked"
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
          "Move the database onto a separate static HTML folder inside the same server disk and raise timeouts",
          "Disable HTTPS encryption on the homepage so the server skips TLS handshakes during traffic spikes",
          "Serve static poster via S3 + CDN; put backend behind Load Balancer + Auto Scaling",
          "Bundle the frontend, backend, database, and analytics into one large container with expanded server log storage"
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
          "Edit the GitHub file in the web UI and force-push; leaked access keys automatically deactivate once removed from the latest branch",
          "Change the repository visibility from public to private and wait for the cloud billing cycle to reset next month",
          "Switch the AWS region from Mumbai to Singapore so the unauthorized GPU servers lose access to the account",
          "Revoke leaked keys & kill rogue GPUs; use env vars, IAM roles, and billing alarms"
        ],
        "correctIndex": 3,
        "takeaway": "Never commit cloud keys to Git! Bots scrape public repos in seconds—revoke keys immediately and use IAM Roles + Billing Alerts."
      },
      {
        "id": "r2_c3",
        "title": "Case 3: The Slow Attendance Photo Uploader",
        "topic": "Asynchronous Queues",
        "scenario": "An event check-in app lets volunteers upload group selfies. When a volunteer taps 'Submit', the web server immediately runs a heavy 12-second AI face-blur and watermark script before sending back a 'Success!' response. Whenever 30 volunteers upload at once, the app freezes and times out before the check-in is even saved.",
        "question": "How should a cloud architect redesign this workflow so check-in feels instant (under 1 second)?",
        "options": [
          "Upload to S3, enqueue job in SQS, return 'Success', and process asynchronously",
          "Raise the web server HTTP timeout from 30 seconds to 10 minutes so every volunteer stays connected until blurring finishes",
          "Store raw photo binary blobs inside the primary SQL database table to avoid making external file storage calls",
          "Place a global CDN in front of the POST /upload route so edge locations execute the 12-second AI watermark script directly"
        ],
        "correctIndex": 0,
        "takeaway": "Decouple slow work with a Message Queue (SQS) + background workers so users get instant responses."
      },
      {
        "id": "r2_c4",
        "title": "Case 4: The Midnight Power-Cut Wipeout",
        "topic": "High Availability",
        "scenario": "A local pharmacy delivery startup hosts its entire ordering app and database inside a single Availability Zone in Mumbai. One stormy night, an electrical substation issue takes that single data center offline for 3 hours. Even though the cloud provider has two other healthy data centers in Mumbai, the startup stays completely down and loses ₹4 Lakh in orders.",
        "question": "Why did their app go down even though they were 'on the cloud', and how do you fix it?",
        "options": [
          "Their server CPU was under-provisioned; vertically scaling to a larger instance inside the same data center prevents outages",
          "Single-AZ setup; spread app servers + Multi-AZ database across 2+ zones",
          "Cloud data centers pause non-enterprise workloads during storms unless a CDN caches all POST checkout requests",
          "Their DNS TTL was set too low; raising DNS cache duration to 48 hours keeps a failed data center reachable"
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
          "Keep the bucket public but add a robots.txt file and rename PDFs using random 12-character alphanumeric strings",
          "Move the PDFs into a public GitHub repository so recruiters can clone the entire placement folder using HTTPS",
          "Keep bucket private; issue 5-minute Pre-Signed URLs after login check",
          "Enable public read access strictly during daytime placement hours and manually toggle the bucket private every evening"
        ],
        "correctIndex": 2,
        "takeaway": "Keep storage buckets private by default and serve authorized downloads using time-limited Pre-Signed URLs."
      },
      {
        "id": "r2_c6",
        "title": "Case 6: The 3 AM Idle Server Drain",
        "topic": "Serverless & Cost Optimization",
        "scenario": "A college club built a certificate generator used heavily on the last day of each month (about 400 certificates in 2 hours) and almost zero times on the other 29 days. Currently they pay for two medium EC2 servers running 24/7, wasting 98% of their monthly cloud budget on completely empty CPU cycles.",
        "question": "Which cloud architecture slashes their monthly bill by over 90% without hurting speed on event day?",
        "options": [
          "Upgrade to two dedicated GPU servers running 24/7 so certificate rendering finishes twice as fast on event day",
          "Keep both EC2 servers running all month but attach an additional Multi-AZ relational database for log storage",
          "Migrate the certificate backend onto an always-on Kubernetes cluster with 3 worker nodes so idle traffic balances evenly",
          "Static S3/CloudFront frontend + Serverless Lambda per certificate"
        ],
        "correctIndex": 3,
        "takeaway": "Bursty, occasional workloads belong on Serverless + Static Hosting—zero traffic means near-zero cost."
      },
      {
        "id": "r2_c7",
        "title": "Case 7: The Repeated Leaderboard Freeze",
        "topic": "Database Caching",
        "scenario": "During a live coding contest, 3,000 students keep a real-time leaderboard tab open that refreshes every 5 seconds. Every refresh triggers a heavy SQL 'JOIN + SORT' query across 80,000 submission rows. Within 10 minutes, the database locks up so badly that nobody can even submit new code.",
        "question": "What is the cleanest fix that protects the database while keeping the leaderboard super fast?",
        "options": [
          "Cache the leaderboard in Redis so 3,000 readers hit RAM instead of SQL",
          "Move the SQL database tables into Amazon Glacier Archive storage to reduce active query load during the contest",
          "Execute the heavy SQL JOIN inside an AWS Lambda function every 5 seconds per student so queries run in serverless mode",
          "Store all 80,000 submission rows inside each student's browser localStorage and compute global ranks client-side"
        ],
        "correctIndex": 0,
        "takeaway": "Never let thousands of identical read queries hammer your primary database—put a fast Cache in front of read-heavy views."
      },
      {
        "id": "r2_c8",
        "title": "Case 8: The 'Works on My Laptop' Deployment Disaster",
        "topic": "Containers & CI/CD",
        "scenario": "Four teammates build a campus cab-sharing app. On Developer A's Mac it runs Node 20; on Developer B's Windows laptop it runs Node 16; on the production cloud server an older library crashes the payment route right before the demo. Every manual FTP upload breaks something new.",
        "question": "Which cloud-native practice guarantees the app runs identically everywhere and deploys cleanly?",
        "options": [
          "Upload source files directly into an S3 bucket and point DNS records straight at the raw JavaScript folder",
          "Package app + runtime in Docker containers and deploy via CI/CD",
          "Give all four teammates direct SSH root access to edit live production files simultaneously over SFTP",
          "Remove dependency lockfiles so the production server automatically downloads whichever library version was released most recently"
        ],
        "correctIndex": 1,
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
              "Reboot into the larger machine right away and show a static maintenance notice banner during peak sales",
              "Move checkout API calculations into browser cookies so the backend server only receives final totals",
              "Horizontal Auto Scaling behind a Load Balancer (zero downtime)",
              "Attach a larger S3 Object Storage bucket to the server so excess CPU load spills into object storage"
            ],
            "correctIndex": 2,
            "takeaway": "Horizontal Auto Scaling behind a Load Balancer absorbs spikes without reboot downtime."
          },
          {
            "id": "r4_sp_c2",
            "question": "One of your 4 running CampusKart web servers freezes due to a memory leak, returning errors to 25% of students. How does a properly configured Load Balancer handle this automatically?",
            "options": [
              "It pauses all 4 servers simultaneously until an engineer logs in over SSH to clear memory",
              "It doubles traffic to the frozen server to flush stalled TCP sockets and force a clean restart",
              "It caches failed HTTP 500 error responses at global CDN edge nodes so requests stop hitting the backend",
              "Health Checks drop the bad server while Auto Scaling replaces it"
            ],
            "correctIndex": 3,
            "takeaway": "Load Balancer Health Checks + Auto Scaling give apps self-healing resilience."
          },
          {
            "id": "r4_sp_c3",
            "question": "Right after checkout, CampusKart generates a PDF ticket and sends a confirmation email. Traffic surges 15x and the slow email server stalls checkout completely. How do you fix it?",
            "options": [
              "Decouple checkout & email/PDF worker using an SQS Queue",
              "Increase the frontend HTTP request timeout to 5 minutes so checkout waits patiently for the slow email server",
              "Store PDF tickets directly in Redis RAM forever and skip sending confirmation emails during high load",
              "Move the SMTP email server into the same process as the database to eliminate network hops"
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
              "Server #2 uses a newer HTTP version that blocks JPEG rendering across multiple instances",
              "Local disks aren't shared; store uploads in central Object Storage (S3)",
              "Load Balancers automatically strip image attachments whenever traffic crosses 1,000 requests per minute",
              "Browser caches delete image URLs whenever a user switches between Wi-Fi and mobile data"
            ],
            "correctIndex": 1,
            "takeaway": "Never store user uploads on a single server's local disk—centralize them in Object Storage (S3)."
          },
          {
            "id": "r4_sp_d2",
            "question": "Every user opening the CampusKart home screen queries the database for the 'Top 20 Trending Campus Deals'. That single read query is consuming 80% of your database CPU.",
            "options": [
              "Move the Top 20 SQL table into Amazon Glacier cold archive so repeated reads skip primary SSD disks",
              "Require every student to re-authenticate with MFA before viewing the public trending homepage",
              "Cache Top 20 in Redis (60s TTL) so reads hit memory, not DB",
              "Run two identical SQL queries back-to-back per page load so the database query planner warms up faster"
            ],
            "correctIndex": 2,
            "takeaway": "Short-TTL in-memory caching removes massive read pressure from databases."
          },
          {
            "id": "r4_sp_d3",
            "question": "Your primary relational database is struggling because analytics dashboards and student browsing are generating 10x more READs than WRITEs. What database feature helps immediately?",
            "options": [
              "Turn off automated daily snapshots and binary logging to save disk write bandwidth during launch",
              "Combine all product, user, and order tables into one unindexed JSON log file on the web server",
              "Disable database connection pooling so every single student opens an isolated dedicated TCP session",
              "Add a Read Replica to offload browsing & analytics reads"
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
              "Move DB to a Private Subnet allowing only app Security Groups",
              "Keep the database public on 0.0.0.0/0 but change the default port from 5432 to 5439 so bots ignore it",
              "Leave the public IP open as long as the database password uses at least 10 mixed-case characters",
              "Disable TLS encryption on database connections so firewall logs can inspect incoming packets faster"
            ],
            "correctIndex": 0,
            "takeaway": "Always isolate databases in Private Subnets with strict Security Group rules."
          },
          {
            "id": "r4_sp_s2",
            "question": "A bot script starts hammering CampusKart's /login and /coupon endpoints 2,000 times per second to guess student passwords and promo codes. What cloud shield stops this at the edge?",
            "options": [
              "Scaling up your relational database vertically so it processes all 2,000 bot requests without slowing down",
              "Web Application Firewall (WAF) with Rate Limiting at the edge",
              "Cache the /login POST response inside CloudFront CDN so repeated visitors share one cached session",
              "Moving the login form into a public S3 bucket so backend compute instances stop seeing login requests"
            ],
            "correctIndex": 1,
            "takeaway": "WAF + Rate Limiting drops malicious bot floods before they exhaust your servers or bill."
          },
          {
            "id": "r4_sp_s3",
            "question": "A volunteer helping manage CampusKart banners needs access to view analytics dashboards only. Which IAM setup is safest?",
            "options": [
              "Share the root account email and password so the volunteer never gets blocked by missing permissions",
              "Assign full AdministratorAccess to a shared club login and remind volunteers not to touch EC2 or billing",
              "Dedicated read-only analytics IAM role + MFA enabled",
              "Make the internal analytics dashboard completely public with no login required via an unlisted URL"
            ],
            "correctIndex": 2,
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
              "Purchase a 3-year reserved bare-metal host so the hourly server rate drops slightly during idle periods",
              "Add a Load Balancer in front of the thumbnail server to spread those 50 daily uploads across 2 instances",
              "Keep the dedicated server running 24/7 but disable CloudWatch error logs to reduce storage charges",
              "S3-triggered Serverless Lambda function (pay per resize)"
            ],
            "correctIndex": 3,
            "takeaway": "Event-driven Serverless (S3 → Lambda) is built for occasional background triggers at tiny cost."
          },
          {
            "id": "r4_sp_o2",
            "question": "How do you make sure CampusKart NEVER gets hit by a surprise ₹50,000 cloud bill while you're busy with semester exams?",
            "options": [
              "Automated Cloud Budget & Billing Alarms (50% / 80% / 100%)",
              "Wait for the monthly PDF invoice email at the end of the billing cycle before checking usage graphs",
              "Keep unused EC2 servers stopped while leaving 5 TB of high-IOPS SSD storage volumes permanently attached",
              "Disable IAM audit logging and CloudWatch metrics so monitoring services consume zero cloud credits"
            ],
            "correctIndex": 0,
            "takeaway": "Always configure automated Budget Alarms on day one of any cloud project."
          },
          {
            "id": "r4_sp_o3",
            "question": "CampusKart must keep old payment receipts for 3 years for club auditing, even though nobody opens receipts older than 30 days. What storage trick saves up to 80%?",
            "options": [
              "Store all 3 years of receipts inside high-speed Redis in-memory RAM so auditors open them in 1 ms",
              "S3 Lifecycle Policy moving >30-day receipts to Glacier Archive",
              "Duplicate all old receipt PDFs onto every running web server's root EBS disk for faster local access",
              "Delete all receipts after 30 days and keep only a single local screenshot on the club treasurer's phone"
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
              "Manually rebooting into a bigger server instance type every time average CPU crosses 90%",
              "Attaching a larger S3 Object Storage bucket directly to the server's CPU",
              "Stateless servers behind a Load Balancer with Auto Scaling",
              "Raising browser HTTP timeout limits from 30 seconds to 5 minutes"
            ],
            "correctIndex": 2,
            "takeaway": "Load Balancers + Auto Scaling handle unpredictable traffic spikes automatically."
          },
          {
            "id": "r4_ov_s2",
            "question": "Product photos load slowly because every student downloads 5 MB files directly from a single origin server in Mumbai. What fixes this?",
            "options": [
              "Increasing the primary relational SQL database RAM from 4 GB to 32 GB for faster image reads",
              "Switching the website from encrypted HTTPS to plain HTTP",
              "Disabling browser caching headers on all product image routes",
              "Store images in S3 and deliver globally via CloudFront CDN"
            ],
            "correctIndex": 3,
            "takeaway": "S3 + CDN offloads heavy media from your servers and speeds up page loads everywhere."
          },
          {
            "id": "r4_ov_s3",
            "question": "Checkout freezes for 10 seconds because generating a PDF ticket and sending email happens before the 'Order Confirmed' screen appears. Best cloud fix?",
            "options": [
              "Queue PDF/email jobs in SQS for background workers",
              "Store PDF tickets inside browser cookies and skip server-side order verification",
              "Run the SMTP email daemon inside the relational database container to eliminate internal network hops",
              "Ask students not to close their browser tab for 2 minutes after tapping Pay"
            ],
            "correctIndex": 0,
            "takeaway": "Queues separate fast user-facing actions from slower background processing."
          },
          {
            "id": "r4_ov_s4",
            "question": "One of 4 CampusKart app servers freezes unexpectedly. How do you ensure students never see errors from that broken machine?",
            "options": [
              "Assign a teammate to SSH into all 4 servers manually every 5 minutes",
              "Load Balancer Health Checks auto-removing unhealthy servers",
              "Schedule an automated cron job that reboots all 4 production servers simultaneously every hour",
              "Remove the Load Balancer and point DNS directly at Server #1's public IP"
            ],
            "correctIndex": 1,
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
              "Archive the Trending table into Glacier cold storage during peak launch hours",
              "Make the database publicly accessible so students query trending deals directly from frontend JavaScript",
              "In-memory Cache (Redis) in front of the database",
              "Disable database indexes on the Deals table so write queries run slightly faster"
            ],
            "correctIndex": 2,
            "takeaway": "Caching eliminates repetitive read spikes on your primary database."
          },
          {
            "id": "r4_ov_d2",
            "question": "Your CampusKart database currently has a public IP open to 0.0.0.0/0. What is the secure cloud network setup?",
            "options": [
              "Keep it open on 0.0.0.0/0 but change the port from 5432 to 5444 for obscurity",
              "Leave the public IP enabled as long as the database password uses at least 10 mixed characters",
              "Turn off TLS encryption so network firewalls can inspect SQL queries faster",
              "Private Subnet accessible only by the backend Security Group"
            ],
            "correctIndex": 3,
            "takeaway": "Databases should live in Private Subnets unreachable from the open internet."
          },
          {
            "id": "r4_ov_d3",
            "question": "A bot floods your /login endpoint 2,000 times per second trying to hijack student accounts. What blocks it before hitting your app?",
            "options": [
              "Web Application Firewall (WAF) with Rate Limiting",
              "Upgrading your S3 bucket storage tier to Intelligent-Tiering",
              "Add a Read Replica to your relational database so brute-force login checks process faster",
              "Enabling public read access on your static assets bucket"
            ],
            "correctIndex": 0,
            "takeaway": "WAF + Rate Limiting shields login and checkout routes from automated abuse."
          },
          {
            "id": "r4_ov_d4",
            "question": "An intern only needs to view event analytics reports—never delete servers or see user passwords. What IAM principle applies?",
            "options": [
              "Sharing the single Root Administrator email and password across the entire core volunteer team",
              "Least Privilege (read-only IAM role + MFA)",
              "Granting temporary Full AdministratorAccess and trusting verbal guidelines",
              "Disabling IAM authentication on internal dashboards for faster access"
            ],
            "correctIndex": 1,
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
              "Adding a second always-on EC2 server behind a Load Balancer to distribute those 50 daily jobs",
              "Disabling CloudWatch metrics while keeping the dedicated server running 24/7",
              "Event-driven Serverless Function (AWS Lambda) on S3 upload",
              "Moving the thumbnail script onto a Multi-AZ relational database instance"
            ],
            "correctIndex": 2,
            "takeaway": "Serverless charges only for actual milliseconds of execution—ideal for sporadic tasks."
          },
          {
            "id": "r4_ov_c2",
            "question": "One data center in Mumbai loses power for 2 hours. How do you ensure CampusKart stays live with zero panic?",
            "options": [
              "Vertically scaling the single Mumbai server to 64 GB RAM inside the same Availability Zone",
              "Increase DNS cache TTL to 48 hours so browsers keep retrying the offline IP",
              "Store all live order tables exclusively inside browser localStorage",
              "Multi-AZ deployment with automatic failover"
            ],
            "correctIndex": 3,
            "takeaway": "Multi-AZ deployment keeps your app running seamlessly through single data-center failures."
          },
          {
            "id": "r4_ov_c3",
            "question": "A buggy script accidentally deletes today's order rows at 2:15 PM. Which managed database feature lets you restore to 2:14 PM?",
            "options": [
              "Automated Backups with Point-in-Time Recovery (PITR)",
              "Adding a global CloudFront CDN edge node in front of the API",
              "Enabling horizontal Auto Scaling on the frontend web tier",
              "Switching the object storage bucket policy from public read access to private authenticated access"
            ],
            "correctIndex": 0,
            "takeaway": "Point-in-Time Recovery lets you rewind a managed database to the exact minute before an accident."
          },
          {
            "id": "r4_ov_c4",
            "question": "How do you store 3 years of old audit receipts cheaply AND avoid surprise monthly cloud bills?",
            "options": [
              "Keep all 3 years of receipts inside Redis RAM and review PDF invoices once at the end of semester",
              "S3 Lifecycle to Glacier + automated Cloud Budget Alarms",
              "Attach a 5 TB SSD volume to a stopped EC2 server and turn off billing notifications",
              "Delete all audit logs every night and rely on browser history for financial records"
            ],
            "correctIndex": 1,
            "takeaway": "Lifecycle archiving + Budget Alarms keep cloud costs predictable and lean."
          }
        ]
      }
    ]
  }
};
