/*
   Emami Partner Academy — demo course content (used only by demo.js "Load demo data").
   Four native courses written as lessons + quizzes. The content is general good practice, accurate as of Dec 2026,
   and written for partner staff (vendors, retainers, off-roll and subsidiary staff). It is not Emami policy text.
*/

const q = (id, type, text, options, correct, explanation) => ({
    id, type, text, explanation,
    options: options.map((t, i) => ({ id: 'abcdefgh'[i], text: t })),
    correct: [].concat(correct),
});
const TF = ['True', 'False'];

const COURSES = [
    {
        key: 'cyber',
        title: 'Cyber Security Awareness 2026',
        category: 'Information Security',
        color: 'indigo',
        level: 'Beginner',
        sequential: true,
        catalog: false,
        mandatory: true,
        description: 'The yearly mandatory programme for everyone who uses an Emami system or handles Emami information: how attackers trick people, how to protect your accounts and devices, and what to do when something looks wrong.',
        objectives: [
            'Recognise phishing emails, messages, calls and QR codes',
            'Create strong passphrases and use multi-factor authentication safely',
            'Handle devices and Emami information securely, at work and on the move',
            'Report a suspected incident quickly and correctly',
        ],
        modules: [
            {
                type: 'lesson', title: 'Phishing and social engineering', durationMin: 8,
                description: 'How attackers use emails, messages and calls to trick people, and the signs that give them away.',
                content: { blocks: [
                    { t: 'p', text: 'Most cyber attacks do not start with clever hacking. They start with a **person being tricked** into clicking a link, opening an attachment, sharing a code or approving a payment. This is called **social engineering**, and phishing is its most common form.' },
                    { t: 'h', text: 'What phishing looks like' },
                    { t: 'list', items: [
                        '**Email phishing**: a message that looks like it comes from a bank, a courier, a colleague or Emami, asking you to click, log in or open a file.',
                        '**Smishing and WhatsApp scams**: the same trick by SMS or chat, often about a parcel, a KYC update or a prize.',
                        '**Vishing**: a phone call from someone pretending to be IT support, a bank or a senior manager.',
                        '**Quishing**: a QR code on a poster, a parcel or an email that leads to a fake login page.',
                    ] },
                    { t: 'keypoints', title: 'Warning signs', items: [
                        'Urgency or fear: "your account will be blocked today", "pay before 5 pm"',
                        'A sender address or link that does not match the organisation it claims to be from',
                        'Requests for passwords, one-time codes, bank details or gift cards',
                        'Unexpected attachments, especially .zip, .html, .exe or macro-enabled Office files',
                        'Changes to bank details for a payment, sent only by email',
                    ] },
                    { t: 'callout', tone: 'tip', title: 'Check before you click', text: 'Hover over a link to see where it really goes. If you are unsure, do not use the link: open the website yourself or call the person on a number you already know.' },
                    { t: 'h', text: 'Business email compromise' },
                    { t: 'p', text: 'A common fraud targets partners who send invoices or receive payments. The attacker sends an email that looks like it comes from a known contact and asks for a change of bank account, or for an urgent payment. **Always confirm any change of bank details by phone, using a number you already have**, never one given in the same email.' },
                    { t: 'quote', text: 'Attackers do not break in, they log in.', by: 'A common saying in security teams' },
                    { t: 'divider' },
                    { t: 'callout', tone: 'warn', title: 'Never share a one-time code', text: 'No genuine IT team, bank or Emami employee will ever ask you for an OTP, a password or an authenticator approval. Anyone who asks is an attacker.' },
                ] },
            },
            {
                type: 'lesson', title: 'Passwords and multi-factor authentication', durationMin: 7,
                description: 'Passphrases, password managers and using MFA without falling for MFA fatigue.',
                content: { blocks: [
                    { t: 'p', text: 'A stolen password is still the easiest way into a system. Strong, unique passwords and multi-factor authentication (MFA) stop most account takeovers.' },
                    { t: 'h', text: 'Make passwords long, not complicated' },
                    { t: 'list', items: [
                        'Use a **passphrase** of at least 12 to 15 characters, for example four unrelated words with a number.',
                        'Use a **different password for every account**. When one website is breached, attackers try the same password everywhere.',
                        'Never write passwords on sticky notes or save them in a plain text file or a chat.',
                        'A company-approved **password manager** can remember long, unique passwords for you.',
                    ] },
                    { t: 'callout', tone: 'info', title: 'Example', text: 'Weak: Emami@123. Strong: "Mango-River-Lantern-47" (do not use this exact one).' },
                    { t: 'h', text: 'Multi-factor authentication' },
                    { t: 'p', text: 'MFA asks for a second proof besides your password, such as a code or an approval on your phone. Even if your password is stolen, the attacker cannot sign in without that second factor.' },
                    { t: 'keypoints', title: 'Use MFA safely', items: [
                        'Approve a sign-in request **only when you have just tried to sign in yourself**.',
                        'If you get approval requests you did not start, deny them, change your password and report it: this is called **MFA fatigue**, and it means someone already has your password.',
                        'Never read out or forward an MFA or OTP code to anyone.',
                    ] },
                    { t: 'divider' },
                    { t: 'p', text: 'If you think a password may be known to someone else, change it immediately and tell your Emami contact.' },
                ] },
            },
            {
                type: 'lesson', title: 'Safe devices and data handling at work', durationMin: 8,
                description: 'Locking screens, updates, USB drives, public Wi-Fi and keeping Emami information where it belongs.',
                content: { blocks: [
                    { t: 'p', text: 'Whether you work at an Emami site, a warehouse, your own office or on the road, the devices and information you use for Emami work need the same care.' },
                    { t: 'h', text: 'Your devices' },
                    { t: 'list', items: [
                        '**Lock your screen** whenever you step away (Windows key + L on a PC).',
                        'Install updates for the operating system, browser and apps promptly; most attacks use known, already-fixed weaknesses.',
                        'Do not plug in USB drives or chargers you found or were given unexpectedly.',
                        'Keep antivirus switched on, and never disable security tools to "make something work".',
                    ] },
                    { t: 'h', text: 'Working on the move' },
                    { t: 'list', items: [
                        'Avoid public Wi-Fi for work; use your mobile hotspot or an approved VPN.',
                        'Watch out for people reading your screen in trains, airports and cafes.',
                        'Never leave a laptop or phone unattended in a vehicle or a public place.',
                    ] },
                    { t: 'h', text: 'Emami information' },
                    { t: 'keypoints', items: [
                        'Use only the systems and channels Emami gave you; do not move Emami data to personal email, personal cloud drives or personal WhatsApp groups.',
                        'Share information only with people who need it for the work.',
                        'Keep a clear desk: lock away printed documents and collect printouts at once.',
                        'Dispose of paper with shredders and return or wipe devices as instructed.',
                    ] },
                    { t: 'callout', tone: 'warn', title: 'Generative AI tools', text: 'Do not paste Emami documents, prices, formulas, customer or employee data into public AI chatbots or translation websites. Anything you paste may be stored and reused.' },
                ] },
            },
            {
                type: 'lesson', title: 'Spotting and reporting incidents', durationMin: 5,
                description: 'What counts as an incident, what to do in the first minutes, and why reporting fast matters.',
                content: { blocks: [
                    { t: 'p', text: 'A security incident is anything that could put Emami systems or information at risk. **Reporting quickly is the single most useful thing you can do.** A phishing click reported in five minutes is a small problem; the same click found three weeks later can be a serious breach.' },
                    { t: 'h', text: 'Report it when' },
                    { t: 'list', items: [
                        'You clicked a suspicious link, opened a suspicious attachment or entered your password on a page you now doubt.',
                        'You received MFA requests or OTPs you did not ask for.',
                        'A laptop, phone, ID card or document with Emami information is lost or stolen.',
                        'Emami information was sent to the wrong person.',
                        'Your device behaves strangely: pop-ups, files you cannot open, programs starting by themselves.',
                    ] },
                    { t: 'keypoints', title: 'In the first minutes', items: [
                        'Do not panic and do not try to investigate or "fix" it yourself.',
                        'If you suspect malware, disconnect the device from the network (Wi-Fi off or cable out) but do not switch it off.',
                        'Do not delete the suspicious email or files: they are evidence.',
                        'Tell your Emami contact and the Emami IT Service Desk straight away, with what happened and when.',
                    ], ordered: false },
                    { t: 'callout', tone: 'info', title: 'You will not be blamed for reporting', text: 'Anyone can be tricked. People are thanked for reporting quickly; the real risk is staying silent.' },
                ] },
            },
            {
                type: 'quiz', title: 'Cyber Security: final assessment', durationMin: 10,
                description: '10 questions. Pass mark 70%. You have 3 attempts.',
                content: { passMark: 70, shuffle: true, attempts: 3, showAnswers: true, timeLimitMin: null, questions: [
                    q('q1', 'single', 'You receive an email from a known supplier asking you to update their bank account details for the next payment. What should you do?',
                        ['Update the details, because the email address looks right', 'Reply to the email asking them to confirm', 'Call the supplier on a number you already have to confirm', 'Forward it to a colleague to process'], 'c',
                        'Bank-detail changes are a classic business email compromise. Confirm by phone on a number you already know, never through the same email.'),
                    q('q2', 'multi', 'Which of these are warning signs of phishing? (Choose all that apply)',
                        ['Pressure to act urgently', 'A link that goes to a different website than it claims', 'A request for an OTP or password', 'An email from a colleague about a meeting you both attend'], ['a', 'b', 'c'],
                        'Urgency, mismatched links and requests for codes or passwords are the three most common signs.'),
                    q('q3', 'truefalse', 'An IT support person may ask you for your one-time code to fix your account.', TF, 'b',
                        'False. No genuine support team ever needs your OTP or password.'),
                    q('q4', 'single', 'Which is the strongest password?', ['Emami@2026', 'P@ssw0rd!', 'Mango-River-Lantern-47', 'Ravi1985'], 'c',
                        'Length beats complexity: a long passphrase of unrelated words is far harder to crack.'),
                    q('q5', 'single', 'You get three MFA approval requests on your phone that you did not start. What does this most likely mean?',
                        ['The app has a bug', 'Someone has your password and is trying to sign in', 'IT is testing your account', 'Your phone needs an update'], 'b',
                        'Unexpected MFA prompts mean someone already has your password. Deny them, change your password and report it.'),
                    q('q6', 'truefalse', 'It is fine to paste an Emami price list into a public AI chatbot to reformat it.', TF, 'b',
                        'False. Anything pasted into public AI tools may be stored and reused outside Emami.'),
                    q('q7', 'single', 'You find a USB drive labelled "Salary 2026" in the car park. What should you do?',
                        ['Plug it in to find the owner', 'Hand it to security or IT without plugging it in', 'Keep it for your own use', 'Throw it away'], 'b',
                        'Dropped USB drives are a known attack. Never plug in an unknown device.'),
                    q('q8', 'multi', 'You clicked a link and typed your password, then realised the page was fake. What should you do? (Choose all that apply)',
                        ['Change your password immediately', 'Report it to your Emami contact and IT straight away', 'Delete the email so nobody sees it', 'Wait to see if anything happens'], ['a', 'b'],
                        'Change the password and report at once. Keep the email: it is evidence.'),
                    q('q9', 'single', 'What is the safest way to connect to work systems from a railway station?',
                        ['The free station Wi-Fi', 'Your mobile hotspot or an approved VPN', 'Any open Wi-Fi with a strong signal', 'A cafe Wi-Fi with a password on the wall'], 'b',
                        'Public Wi-Fi can be watched or faked. Use your own hotspot or an approved VPN.'),
                    q('q10', 'truefalse', 'If you suspect malware on your laptop, you should disconnect it from the network but not switch it off.', TF, 'a',
                        'True. Disconnecting stops the spread; leaving it on keeps evidence for investigators.'),
                ] },
            },
        ],
    },
    {
        key: 'conduct',
        title: 'Partner Code of Conduct',
        category: 'Compliance',
        color: 'violet',
        level: 'Beginner',
        sequential: true,
        catalog: false,
        description: 'The standards of integrity, fairness and safety expected of every partner who works with or for Emami, and how to raise a concern.',
        objectives: [
            'Understand the standards of behaviour expected of partners',
            'Handle gifts, hospitality and conflicts of interest correctly',
            'Know how to raise a concern without fear of retaliation',
        ],
        modules: [
            {
                type: 'lesson', title: 'Our expectations of partners', durationMin: 6,
                description: 'Integrity, fair labour, safety, confidentiality and respect for the law.',
                content: { blocks: [
                    { t: 'p', text: 'Emami works with thousands of partners. Customers and regulators judge Emami by how everyone acting for it behaves, so we expect partners to follow the same principles we follow ourselves.' },
                    { t: 'keypoints', title: 'The essentials', items: [
                        '**Act with integrity**: no bribery, kickbacks or facilitation payments, to anyone, in any form.',
                        '**Obey the law**: including labour, tax, environmental, competition and anti-corruption laws.',
                        '**Treat people fairly**: no child or forced labour, at least minimum wages, safe working conditions, and no discrimination or harassment.',
                        '**Protect information**: keep Emami and customer information confidential and use it only for the work.',
                        '**Keep honest records**: invoices, timesheets and reports must be accurate and complete.',
                    ] },
                    { t: 'callout', tone: 'info', title: 'Applies to your team too', text: 'If your organisation uses sub-contractors or staff for Emami work, you are responsible for making sure they follow these standards as well.' },
                    { t: 'quote', text: 'Integrity is doing the right thing, even when no one is watching.' },
                ] },
            },
            {
                type: 'lesson', title: 'Gifts, conflicts of interest and speaking up', durationMin: 6,
                description: 'What you may give or accept, how to declare a conflict, and how to raise a concern.',
                content: { blocks: [
                    { t: 'h', text: 'Gifts and hospitality' },
                    { t: 'p', text: 'Gifts can look like an attempt to influence a decision. Do not offer Emami employees cash, vouchers, expensive gifts, travel or entertainment. Small items of token value on festivals, such as sweets, are generally acceptable; **when in doubt, ask your Emami contact first.**' },
                    { t: 'h', text: 'Conflicts of interest' },
                    { t: 'list', items: [
                        'A conflict exists when a personal or family interest could affect, or look like it affects, a business decision.',
                        'Examples: a relative working in the Emami team that chooses your firm, or an Emami employee holding a stake in your business.',
                        'Declare any possible conflict in writing to your Emami contact. Declaring it is not wrong; hiding it is.',
                    ] },
                    { t: 'h', text: 'Speaking up' },
                    { t: 'p', text: 'If you see or are asked to do something that breaks the law or these standards, raise it with your Emami contact, or through Emami\'s whistle-blower channel if you prefer. Concerns raised in good faith are protected: **retaliation against anyone who speaks up is not tolerated.**' },
                    { t: 'callout', tone: 'warn', title: 'Red flag', text: 'Anyone asking for a "commission", "speed money" or a personal favour to approve your invoice or order is asking for a bribe. Refuse and report it.' },
                ] },
            },
            {
                type: 'quiz', title: 'Code of Conduct: check your understanding', durationMin: 5,
                description: '6 questions. Pass mark 70%.',
                content: { passMark: 70, shuffle: true, attempts: 0, showAnswers: true, timeLimitMin: null, questions: [
                    q('q1', 'single', 'An Emami employee suggests your next order will be approved faster for a small "processing fee" paid to them. This is:',
                        ['A normal practice', 'A bribe that you must refuse and report', 'Acceptable if it is below Rs 1,000', 'Fine if it is paid in cash'], 'b', 'Any payment to influence or speed up a decision is a bribe, whatever the amount.'),
                    q('q2', 'truefalse', 'Your cousin works in the Emami team that evaluates your company\'s bid. You should declare this.', TF, 'a', 'True. Declaring a possible conflict lets it be managed fairly.'),
                    q('q3', 'single', 'Which gift to an Emami employee is generally acceptable?', ['A box of sweets on Diwali', 'A smartphone', 'Shopping vouchers', 'A weekend trip'], 'a', 'Only items of token value are acceptable; ask your Emami contact when unsure.'),
                    q('q4', 'multi', 'Which of these are expected of partners? (Choose all that apply)', ['Paying at least minimum wages', 'Keeping accurate invoices and timesheets', 'Using child labour during peak season', 'Keeping Emami information confidential'], ['a', 'b', 'd'], 'Child labour is never acceptable.'),
                    q('q5', 'truefalse', 'A person who raises a concern in good faith may be penalised if the concern turns out to be wrong.', TF, 'b', 'False. Good-faith concerns are protected even if no wrongdoing is found.'),
                    q('q6', 'single', 'Your sub-contractor works on an Emami site. Who must make sure they follow the Code?', ['Only Emami', 'Nobody, they are not Emami staff', 'Your organisation', 'The site security guard'], 'c', 'Partners are responsible for their own sub-contractors and staff.'),
                ] },
            },
        ],
    },
    {
        key: 'privacy',
        title: 'Data Privacy Essentials (DPDP Act 2023)',
        category: 'Compliance',
        color: 'teal',
        level: 'Intermediate',
        sequential: true,
        catalog: true,
        description: 'What India\'s Digital Personal Data Protection Act, 2023 means for anyone who handles personal data of customers, consumers, employees or partners for Emami.',
        objectives: [
            'Explain the key roles and principles of the DPDP Act, 2023',
            'Handle personal data with valid consent and only for its purpose',
            'Recognise and report a personal data breach',
        ],
        modules: [
            {
                type: 'lesson', title: 'What the DPDP Act means for you', durationMin: 7,
                description: 'Data Principals, Data Fiduciaries, consent and individual rights.',
                content: { blocks: [
                    { t: 'p', text: 'The **Digital Personal Data Protection Act, 2023** (DPDP Act) governs how digital personal data of individuals in India is collected and used. It applies to Emami, and to partners who process personal data on Emami\'s behalf.' },
                    { t: 'h', text: 'Key roles' },
                    { t: 'list', items: [
                        '**Data Principal**: the individual the data is about, such as a consumer, a retailer contact or an employee.',
                        '**Data Fiduciary**: the organisation that decides why and how the data is processed (for example Emami).',
                        '**Data Processor**: an organisation that processes data on behalf of a Data Fiduciary, which is often the role of a partner.',
                    ] },
                    { t: 'keypoints', title: 'Principles to remember', items: [
                        'Process personal data only for a lawful purpose, with **consent** or for a legitimate use allowed by the Act.',
                        'Consent must be free, specific, informed, unconditional and unambiguous, given by a clear affirmative action, and can be withdrawn.',
                        'Collect only the data needed for the stated purpose, and erase it when it is no longer needed.',
                        'Keep data accurate and protect it with reasonable security safeguards.',
                        'Children\'s data (under 18) needs verifiable consent of a parent or guardian.',
                    ] },
                    { t: 'h', text: 'Rights of individuals' },
                    { t: 'p', text: 'Individuals can ask for information about how their data is processed, ask for correction or erasure, have grievances redressed and nominate someone to act for them. Requests you receive about Emami data should be passed to your Emami contact promptly.' },
                    { t: 'callout', tone: 'info', title: 'Penalties', text: 'The Data Protection Board of India can impose significant penalties; failing to take reasonable security safeguards to prevent a personal data breach can attract a penalty of up to Rs 250 crore.' },
                ] },
            },
            {
                type: 'lesson', title: 'Handling personal data day to day', durationMin: 6,
                description: 'Practical do\'s and don\'ts, and what to do in a data breach.',
                content: { blocks: [
                    { t: 'keypoints', title: 'Do', items: [
                        'Use personal data only for the Emami work it was shared for.',
                        'Store it only in systems Emami has approved, with access limited to people who need it.',
                        'Share the minimum: mask or remove details that are not needed.',
                        'Delete or return data when the work ends, as agreed with Emami.',
                    ] },
                    { t: 'keypoints', title: 'Do not', items: [
                        'Do not send customer or employee lists to personal email or messaging accounts.',
                        'Do not use contact details collected for Emami for your own marketing.',
                        'Do not keep copies "just in case".',
                    ] },
                    { t: 'h', text: 'Personal data breach' },
                    { t: 'p', text: 'A personal data breach is any unauthorised processing, accidental disclosure, loss of access or destruction of personal data. Under the Act, breaches must be reported to the Data Protection Board and to affected individuals, so **tell your Emami contact immediately** if you suspect one.' },
                    { t: 'quote', text: 'If you would not want it done with your own data, do not do it with someone else\'s.' },
                    { t: 'divider' },
                    { t: 'callout', tone: 'tip', text: 'When unsure whether something is allowed, ask before you act. It is always easier to prevent a breach than to fix one.' },
                ] },
            },
            {
                type: 'quiz', title: 'Data privacy: check your understanding', durationMin: 5,
                description: '6 questions. Pass mark 70%.',
                content: { passMark: 70, shuffle: true, attempts: 0, showAnswers: true, timeLimitMin: null, questions: [
                    q('q1', 'single', 'Under the DPDP Act, the individual whose personal data is processed is called the:', ['Data Fiduciary', 'Data Principal', 'Data Processor', 'Data Officer'], 'b', 'The Data Principal is the person the data is about.'),
                    q('q2', 'single', 'A partner that processes consumer data on Emami\'s behalf usually acts as a:', ['Data Fiduciary', 'Data Principal', 'Data Processor', 'Regulator'], 'c', 'Processing on someone else\'s behalf makes you a Data Processor.'),
                    q('q3', 'multi', 'Valid consent under the Act must be: (Choose all that apply)', ['Free and specific', 'Informed', 'Assumed when the person does not object', 'Given by a clear affirmative action'], ['a', 'b', 'd'], 'Silence or inaction is not consent.'),
                    q('q4', 'truefalse', 'Personal data of a 16-year-old can be processed with the child\'s own consent alone.', TF, 'b', 'False. Data of anyone under 18 needs verifiable parental or guardian consent.'),
                    q('q5', 'single', 'You accidentally email a file of retailer phone numbers to the wrong person. What should you do?', ['Nothing, phone numbers are not sensitive', 'Ask the recipient to delete it and tell your Emami contact immediately', 'Wait a week to see if there is a complaint', 'Delete your sent email'], 'b', 'This is a personal data breach: act and report at once.'),
                    q('q6', 'truefalse', 'You may keep a copy of Emami customer data after the contract ends in case it is useful later.', TF, 'b', 'False. Data must be erased or returned when the purpose is over.'),
                ] },
            },
        ],
    },
    {
        key: 'safety',
        title: 'Workplace Safety Basics',
        category: 'Safety',
        color: 'orange',
        level: 'Beginner',
        sequential: false,
        catalog: true,
        description: 'Staying safe at Emami plants, depots and warehouses: protective equipment, moving vehicles, fire and emergencies.',
        objectives: [
            'Follow site safety rules and use the right PPE',
            'Stay safe around forklifts and moving vehicles',
            'Respond correctly to a fire or medical emergency',
        ],
        modules: [
            {
                type: 'lesson', title: 'Safety at a plant or warehouse', durationMin: 6,
                description: 'PPE, moving vehicles, housekeeping and near-miss reporting.',
                content: { blocks: [
                    { t: 'p', text: 'Plants, depots and warehouses have moving machines, vehicles, heights and heavy loads. Most accidents are preventable when everyone follows a few simple rules, every time.' },
                    { t: 'keypoints', title: 'Golden rules', items: [
                        'Wear the PPE required for the area: safety shoes, high-visibility vest, helmet, gloves or goggles as signposted.',
                        'Walk only on marked pedestrian walkways and never behind a reversing vehicle.',
                        'Keep a safe distance from forklifts and make eye contact with the driver before crossing.',
                        'Never operate a machine or forklift you are not trained and authorised for.',
                        'Do not bypass guards or work on equipment that is not isolated (lock-out / tag-out).',
                    ] },
                    { t: 'h', text: 'Good housekeeping' },
                    { t: 'list', items: ['Keep aisles, exits and fire equipment clear.', 'Clean up spills immediately or barricade and report them.', 'Stack material only to the marked height.'] },
                    { t: 'callout', tone: 'tip', title: 'Report near misses', text: 'A near miss is an accident that almost happened. Reporting it helps fix the cause before someone gets hurt.' },
                ] },
            },
            {
                type: 'lesson', title: 'Fire, first aid and emergencies', durationMin: 6,
                description: 'Raising the alarm, using an extinguisher, evacuation and first aid.',
                content: { blocks: [
                    { t: 'h', text: 'If you discover a fire' },
                    { t: 'list', ordered: true, items: ['Raise the alarm and shout "Fire".', 'Call the site emergency number, or 112 / 101 (fire).', 'Fight the fire only if it is small, you are trained and your escape route is clear.', 'Evacuate by the nearest safe exit to the assembly point. Never use a lift.'] },
                    { t: 'keypoints', title: 'Using an extinguisher: P-A-S-S', items: ['**Pull** the pin', '**Aim** at the base of the fire', '**Squeeze** the handle', '**Sweep** from side to side'] },
                    { t: 'callout', tone: 'warn', title: 'Electrical fires', text: 'Never use water on an electrical fire. Use a CO2 or dry powder extinguisher, and isolate power if it is safe to do so.' },
                    { t: 'h', text: 'Medical emergencies' },
                    { t: 'p', text: 'Call the site first-aider and 108 (ambulance) or 112. Do not move an injured person unless they are in immediate danger. Stay with them and keep them calm until help arrives.' },
                    { t: 'quote', text: 'Safety is not a slogan, it is a way of working.' },
                ] },
            },
            {
                type: 'quiz', title: 'Safety: check your understanding', durationMin: 5,
                description: '6 questions. Pass mark 70%.',
                content: { passMark: 70, shuffle: true, attempts: 0, showAnswers: true, timeLimitMin: null, questions: [
                    q('q1', 'single', 'What does the first "P" in P-A-S-S stand for?', ['Push', 'Pull the pin', 'Point', 'Press'], 'b', 'Pull the pin, Aim, Squeeze, Sweep.'),
                    q('q2', 'truefalse', 'Water can be used on an electrical fire if the fire is small.', TF, 'b', 'False. Water conducts electricity. Use CO2 or dry powder.'),
                    q('q3', 'single', 'In India, which single number reaches all emergency services?', ['100', '108', '112', '1098'], 'c', '112 is the unified emergency number.'),
                    q('q4', 'multi', 'Which of these keep you safe around forklifts? (Choose all that apply)', ['Using marked walkways', 'Making eye contact with the driver before crossing', 'Walking behind a reversing forklift', 'Keeping a safe distance'], ['a', 'b', 'd'], 'Never walk behind a reversing vehicle.'),
                    q('q5', 'single', 'During an evacuation you should:', ['Take the lift to save time', 'Go back for your belongings', 'Use the nearest safe exit and go to the assembly point', 'Wait at your desk for instructions'], 'c', 'Leave by the nearest safe exit and report at the assembly point.'),
                    q('q6', 'truefalse', 'A near miss does not need to be reported because nobody was hurt.', TF, 'b', 'False. Reporting near misses prevents future accidents.'),
                ] },
            },
        ],
    },
];

const ORGS = [
    { name: 'BrightLine Logistics Pvt Ltd', domain: 'brightline-logistics.example', ptype: 'Vendor' },
    { name: 'Saffron Packaging Industries', domain: 'saffronpack.example', ptype: 'Vendor' },
    { name: 'Kaveri Facility Services', domain: 'kaveri-fs.example', ptype: 'Off-roll' },
    { name: 'Nimbus IT Consulting', domain: 'nimbus-it.example', ptype: 'Retainer' },
    { name: 'Crestwave Healthcare Ltd', domain: 'crestwave.example', ptype: 'Subsidiary' },
    { name: 'Pioneer Field Sales Associates', domain: 'pioneer-fsa.example', ptype: 'Off-roll' },
];
const PTYPES = ['Vendor', 'Retainer', 'Off-roll', 'Subsidiary'];
const DEPTS = ['Procurement', 'Supply Chain', 'Information Technology'];
const SPOCS = [
    { name: 'Arindam Ghosh', dept: 'Procurement', email: 'arindam.ghosh@emamigroup.example', phone: '9830011223' },
    { name: 'Priya Nair', dept: 'Supply Chain', email: 'priya.nair@emamigroup.example', phone: '9830022334' },
    { name: 'Sourav Mitra', dept: 'Information Technology', email: 'sourav.mitra@emamigroup.example', phone: '9830033445' },
    { name: 'Neha Agarwal', dept: 'Procurement', email: 'neha.agarwal@emamigroup.example', phone: '9830044556' },
];
const FIRST = ['Rahul', 'Sneha', 'Amit', 'Pooja', 'Vikram', 'Ananya', 'Sandeep', 'Ritika', 'Arjun', 'Kavita', 'Manoj', 'Deepika', 'Suresh', 'Ishita', 'Rakesh', 'Meera',
    'Aniket', 'Shreya', 'Gaurav', 'Nandini', 'Tanmay', 'Payel', 'Karthik', 'Divya', 'Abhishek', 'Swati', 'Rohit', 'Lakshmi', 'Imran', 'Farah', 'Debasish', 'Moumita',
    'Harpreet', 'Simran', 'Venkat', 'Aishwarya', 'Kunal', 'Riya', 'Pradeep', 'Sunita', 'Ayan', 'Tanya'];
const LAST = ['Sharma', 'Das', 'Banerjee', 'Iyer', 'Patel', 'Chatterjee', 'Reddy', 'Gupta', 'Mukherjee', 'Singh', 'Nair', 'Bose', 'Kumar', 'Sen', 'Joshi', 'Roy',
    'Menon', 'Khan', 'Dutta', 'Pillai', 'Verma', 'Saha', 'Rao', 'Kapoor'];
const COMMENTS = [
    'Very practical, the phishing examples were exactly what we see.', 'Short and clear. Good refresher.', 'Useful for our whole team.',
    'The quiz explanations helped a lot.', 'Easy to follow on mobile too.', 'Good examples, would like more videos.', 'Clear and to the point.',
    'Learned about MFA fatigue for the first time.', 'Well structured, took about 30 minutes.', 'Relevant for our warehouse staff.',
];
const ANNOUNCEMENTS = [
    { title: 'Cyber Security Awareness 2026 is now live', body: 'This year\'s mandatory Cyber Security Awareness course is assigned to every partner user. It takes about 40 minutes. Please complete it before the due date shown on your course card.', tone: 'info', pinned: true },
    { title: 'New in the catalogue: Data Privacy Essentials', body: 'Learn what India\'s DPDP Act, 2023 means for anyone handling personal data. Open Explore to enrol; it takes about 20 minutes.', tone: 'success', pinned: false },
    { title: 'Beware of fake invoice emails', body: 'Several partners received emails asking to change Emami bank details. Emami never changes bank details by email. Report any such email to your Emami contact.', tone: 'warning', pinned: false },
];

module.exports = { COURSES, ORGS, PTYPES, DEPTS, SPOCS, FIRST, LAST, COMMENTS, ANNOUNCEMENTS };
