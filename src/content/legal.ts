/**
 * Legal and company pages shown inside the app (Account → Legal & information).
 * Keep in sync with the versions published on purplesquad.in.
 */
export const BUSINESS = {
  name: 'Purple Squad',
  structure: 'Sole proprietorship (MSME / Udyam registered)',
  email: 'support@purplesquad.in',
  phone: '+91 76760 76361',
  phoneUri: 'tel:+917676076361',
  website: 'https://purplesquad.in',
  address: 'Pillaiyar Kovil St, Gandhipet, Sivaraj Pet, Tirupathur, Tamil Nadu 635601, India',
} as const;

export const LEGAL_DATES = { effective: '19 October 2026', updated: '19 October 2026' };

export type LegalSection = { heading: string; body?: string[]; bullets?: string[] };
export type LegalDoc = { title: string; intro?: string; sections: LegalSection[] };

const SERVICES = ['Water tank cleaning', 'Sofa repair', 'Mosquito net', 'AC service and repair', 'Washing machine repair', 'Refrigerator repair', 'Water purifier service', 'TV repair', 'Geyser repair', 'Microwave oven repair', 'Dishwasher repair', 'Chimney service'];

const CONTACT: LegalSection = {
  heading: 'Contact and grievance support',
  bullets: [
    `Legal business name: ${BUSINESS.name}`,
    `Business structure: ${BUSINESS.structure}`,
    `Support email: ${BUSINESS.email}`,
    `Customer care: ${BUSINESS.phone}`,
    `Website: ${BUSINESS.website}`,
    `Registered address: ${BUSINESS.address}`,
  ],
  body: [`For privacy grievances, email ${BUSINESS.email} with the subject line "Privacy Grievance".`],
};

const privacy: LegalDoc = {
  title: 'Privacy Policy',
  intro: `Purple Squad is a home appliance repair and maintenance booking platform operated by ${BUSINESS.name}, a sole proprietorship registered in India. This policy explains how we collect, use, store, share and protect your information when you use the Purple Squad app, website (${BUSINESS.website}) and related services.`,
  sections: [
    { heading: '1. Information we collect', bullets: [
      'Personal information: name, mobile number, email address, service address and PIN code, and account details.',
      'Service information: the service you book, appliance details, date and time slot, instructions you give us, service history, reviews and feedback.',
      'Location information: the address or area you choose, used to check service availability and complete bookings. Your device location is used only when you tap "Use my current location" and grant permission.',
      'Payment information: payments are processed by our payment partner (Razorpay). We keep transaction references, amounts, payment status, invoices and refund records. We do not store card numbers, CVV or UPI PINs.',
      'Technical information: device type, operating system, app version and diagnostic information needed for security, performance and troubleshooting.',
    ] },
    { heading: '2. How we use your information', bullets: [
      'Create and manage your account and verify your mobile number by OTP.',
      'Process bookings, assign service professionals and send booking updates.',
      'Process payments, refunds and invoices.',
      'Provide customer support and handle complaints.',
      'Improve the app and our service quality.',
      'Detect fraud, misuse and unauthorized activity, and meet legal obligations.',
    ], body: ['We may send service messages by SMS, WhatsApp, phone call, email or app notification. Promotional messages are sent only where permitted by law and your consent.'] },
    { heading: '3. Sharing of information', body: [
      'We share only what is needed with: the technician or service partner assigned to your booking (name, contact number, address and instructions); our payment partner; OTP, SMS and WhatsApp providers; hosting and technical service providers; our support staff; and government authorities when the law requires it.',
      'We do not sell your personal information to advertisers or data brokers.',
    ] },
    { heading: '4. Data security', body: ['We use reasonable technical and organisational safeguards, including encrypted connections, restricted access and authentication controls. No internet service can guarantee absolute security.'] },
    { heading: '5. Data retention', body: ['We keep personal information only as long as needed to provide services, maintain business records, resolve disputes, prevent fraud or meet legal requirements. After that it is deleted, anonymised or securely disposed of.'] },
    { heading: '6. Your rights and account deletion', body: [
      'You may ask to access, correct or delete your personal information, or close your account. Use Account → Delete account in the app, or email ' + BUSINESS.email + ' from your registered details.',
      'We may keep limited records where the law requires it, for example for tax, accounting, fraud prevention or unresolved transactions.',
    ] },
    { heading: '7. App permissions', bullets: [
      'Location: only when you choose to use your current location to find your service area.',
      'Internet access: to load services, make bookings and process payments.',
    ], body: ['If we add features that need other permissions (such as camera or notifications), the app will ask before using them. You can change permissions anytime in your phone settings.'] },
    { heading: '8. Children', body: ['Purple Squad is intended for people aged 18 and above. We do not knowingly create accounts for children.'] },
    { heading: '9. Third-party services', body: ['We use third-party services for login (Firebase), payments (Razorpay), messaging, maps and hosting. They process information under their own privacy policies and our agreements with them.'] },
    { heading: '10. Changes to this policy', body: ['We may update this policy. The latest version is always available in the app and on our website, and we will give extra notice where the law requires it.'] },
    CONTACT,
  ],
};

const terms: LegalDoc = {
  title: 'Terms and Conditions',
  intro: `These terms govern your use of the Purple Squad app, website and booking services, operated by ${BUSINESS.name}, a sole proprietorship registered in India. By creating an account or making a booking, you agree to these terms.`,
  sections: [
    { heading: '1. Our services', body: ['Purple Squad provides a platform to book home appliance repair, maintenance, installation and related services, including:'], bullets: [...SERVICES, 'Any other service shown in the app'] },
    { heading: '2. Availability', body: ['Services are available only in supported areas and are subject to technician availability. Services may be delivered by Purple Squad directly or through independent service professionals and partners.'] },
    { heading: '3. Eligibility and your account', body: ['You must be at least 18 years old. Please give accurate contact details, address and appliance information, and keep your OTP private.'] },
    { heading: '4. Bookings', body: ['Choose a service, date, time slot and address in the app. A booking is confirmed only when Purple Squad confirms it in the app or by SMS, WhatsApp or email. Time slots depend on availability, and we may contact you to confirm details.'] },
    { heading: '5. Prices and estimates', body: ['Prices in the app may be fixed service fees, inspection charges or estimates. The final price may depend on the appliance condition, the fault, spare parts, extra labour and work you approve. Any extra charge will be told to you before the work is done, and you may decline it.'] },
    { heading: '6. Payments', body: ['Some bookings need an advance payment. The amount and refund conditions are shown before you pay. Please pay only through the app or other official Purple Squad channels; we are not responsible for payments made directly to individuals outside these channels, except where the law says otherwise.'] },
    { heading: '7. Technician visits', body: ['Please provide access to the appliance at the booked time and tell us about any safety hazards. Technicians may refuse unsafe work or work outside the booked scope. We may reschedule because of technician unavailability, weather, safety or other reasons beyond our control.'] },
    { heading: '8. Spare parts and warranty', body: ['If parts are needed, you will be told the price and options before they are fitted. Parts may carry the manufacturer\'s warranty. Any Purple Squad workmanship warranty will be stated in the service description, invoice or booking confirmation. Your statutory consumer rights are not affected.'] },
    { heading: '9. Your responsibilities', bullets: ['Give accurate booking information.', 'Be available at the booked time.', 'Treat service professionals with respect.', 'Approve extra charges before extra work starts.', 'Do not make fraudulent bookings or payment claims.'] },
    { heading: '10. Cancellations and refunds', body: ['Cancellations, rescheduling, refunds and advance payments follow our Cancellation and Refund Policy, available in the app.'] },
    { heading: '11. Delays and complaints', body: ['We try to arrive within the booked window, but delays can happen. To raise a complaint about quality, behaviour, charges or incomplete work, contact support with your booking ID. You may also use consumer protection authorities as allowed by law.'] },
    { heading: '12. App availability', body: ['The app may be briefly unavailable during maintenance, updates or technical issues.'] },
    { heading: '13. Intellectual property', body: ['The Purple Squad name, logo, app design and content belong to Purple Squad or its licensors and may not be copied or used without permission.'] },
    { heading: '14. Limitation of liability', body: ['To the extent allowed by law, Purple Squad is not liable for indirect losses caused by events beyond its reasonable control. Nothing here limits rights you have under consumer law.'] },
    { heading: '15. Suspension and closure', body: ['We may restrict an account to prevent fraud, security threats or serious breaches of these terms. You can ask to close your account at any time.'] },
    { heading: '16. Changes and governing law', body: ['We may update these terms; the latest version is in the app. These terms are governed by the laws of India, and disputes go to the competent courts or consumer forums.'] },
    CONTACT,
  ],
};

const cancellation: LegalDoc = {
  title: 'Cancellation and Refund Policy',
  intro: 'This policy applies to bookings made through the Purple Squad app, website and authorised booking channels. Refunds depend on the booking status, charges disclosed before booking, work performed and applicable consumer law.',
  sections: [
    { heading: '1. Cancelling in the app', body: ['You can cancel a booking yourself from the booking details screen within 1 hour of making it. After that, contact customer support to cancel; the refund rules below still apply.'] },
    { heading: '2. Before technician dispatch', body: ['If a booking is cancelled before a technician is dispatched and no chargeable service, inspection or travel has begun, any advance paid for that booking is refunded in full.'] },
    { heading: '3. After dispatch', body: ['If you cancel after dispatch, a reasonable travel or visit fee may be deducted only if it was clearly shown before booking. The rest of the eligible advance is refunded. No undisclosed cancellation fee will be charged.'] },
    { heading: '4. After arrival or inspection', body: ['If the technician arrives and you decline the service, a visit or inspection charge shown before booking may apply. Repair labour that was not performed is not charged.'] },
    { heading: '5. After work begins', body: ['Once work has started, charges may apply for completed work and parts you approved. Extra work must be approved before it is done.'] },
    { heading: '6. Cancellation by Purple Squad', body: ['If we cancel a paid booking without providing the service, you can choose another appointment or get a full refund of the amount paid for that service.'] },
    { heading: '7. Unsatisfactory or incomplete service', body: ['Tell us if the technician did not come, the work was incomplete or different from what was agreed, you were charged incorrectly, or there is a defect. After review, we may offer rework, a corrected charge, a partial or full refund, or another remedy required by law.'] },
    { heading: '8. Refund processing', body: ['Approved refunds are normally started within 5 to 7 business days of approval. Bank or payment provider timelines may vary. Refunds normally go to the original payment method.'] },
    { heading: '9. Changing your slot', body: ['To change your booking date or time, contact customer support. Changes depend on slot availability. Before technician dispatch this is generally free; any fee after dispatch will have been shown before booking.'] },
    { heading: '10. How to request a cancellation or refund', body: [`Within 1 hour of booking, cancel from the booking details screen. After that, or for refunds, contact ${BUSINESS.email} or ${BUSINESS.phone} with your booking ID, registered mobile number, service date and reason. Your payment and consumer protection rights are not affected.`] },
    { heading: '11. Changes', body: ['Updates will be posted in the app and on our website and do not remove refund rights you already have.'] },
    CONTACT,
  ],
};

const about: LegalDoc = {
  title: 'About Us',
  intro: 'Purple Squad — Your Home. Our Priority.',
  sections: [
    { heading: 'Who we are', body: ['Purple Squad is a technology-driven home appliance service booking platform based in Tamil Nadu, India. We help households book appliance repair, maintenance and installation through a simple, convenient app.'] },
    { heading: 'What we do', body: ['Browse services, add your address, choose a convenient slot, review your booking and get updates until the job is done. Our services include:'], bullets: SERVICES },
    { heading: 'How it works', bullets: ['Choose a service.', 'Select your address and a time slot.', 'Review your booking and pay the advance shown.', 'Get booking confirmation and technician updates.', 'Get your appliance serviced and share your feedback.'] },
    { heading: 'Our mission', body: ['To make home appliance repair and maintenance easy to book and manage, with clear communication, convenient scheduling and dependable service.'] },
    { heading: 'Our vision', body: ['To become a trusted home services platform for households across Tamil Nadu and, as we grow, the rest of India.'] },
    { heading: 'Our commitment', body: ['Clear service information, convenient booking, responsive support and a better experience every time. Service coverage, prices and warranties are shown in the app.'] },
    CONTACT,
  ],
};

export const LEGAL_DOCS = { privacy, terms, cancellation, about } as const;
export type LegalDocKey = keyof typeof LEGAL_DOCS;
