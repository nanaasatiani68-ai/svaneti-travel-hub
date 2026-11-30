import Link from "next/link";

const documents = {
  terms: {
    title: "გამოყენების პირობები",
    english: "Terms & Conditions",
    sections: [
      [
        "1. პლატფორმის დანიშნულება",
        "Georgia Gateway Hub აკავშირებს ტურისტებს ტურების, ტრანსფერების, სასტუმროებისა და სხვა ტურისტული მომსახურების მიმწოდებლებთან. მომსახურების უშუალო მიმწოდებელი მითითებული უნდა იყოს შესაბამის შეთავაზებაში.",
        "Platform purpose",
        "Georgia Gateway Hub connects travelers with providers of tours, transfers, accommodation and other travel services. The actual service provider must be identified in the relevant offer."
      ],
      [
        "2. მომხმარებლის ანგარიში",
        "მომხმარებელი ვალდებულია მიუთითოს სწორი ინფორმაცია, დაიცვას ანგარიშის უსაფრთხოება და არ გამოიყენოს სხვისი ანგარიში უნებართვოდ.",
        "User accounts",
        "Users must provide accurate information, protect their accounts and must not access another person's account without authorization."
      ],
      [
        "3. ჯავშნები",
        "ჯავშნის პირობები, სრული ფასი, მომსახურების მოცულობა და გაუქმების წესები მომხმარებლისთვის ხელმისაწვდომი უნდა იყოს ჯავშნის დადასტურებამდე. მოლოდინში მყოფი მოთხოვნა არ ნიშნავს დადასტურებულ ჯავშანს.",
        "Bookings",
        "Booking conditions, total price, service inclusions and cancellation terms must be available before confirmation. A pending request is not a confirmed booking."
      ],
      [
        "4. აკრძალული მოქმედებები",
        "აკრძალულია თაღლითობა, ყალბი ინფორმაცია, ყალბი შეფასებები, სპამი, დისკრიმინაცია, შევიწროება, მუქარა, უკანონო საქმიანობა და სისტემის უსაფრთხოების დარღვევა.",
        "Prohibited conduct",
        "Fraud, misleading information, fake reviews, spam, discrimination, harassment, threats, unlawful activities and interference with platform security are prohibited."
      ],
      [
        "5. ანგარიშის შეზღუდვა",
        "დარღვევის სიმძიმის მიხედვით შესაძლებელია გაფრთხილება, გამოქვეყნების შეზღუდვა, ანგარიშის დროებითი შეჩერება ან გაუქმება. მომხმარებელს შეუძლია გადაწყვეტილების გადახედვა მოითხოვოს საკონტაქტო ელფოსტით.",
        "Account restrictions",
        "Depending on the severity of a violation, the platform may issue warnings, restrict publishing, suspend or terminate an account. Users may request a review by contacting support."
      ],
      [
        "6. მომხმარებლის უფლებები",
        "ეს პირობები არ ზღუდავს კანონით გარანტირებულ მომხმარებლის უფლებებს. დავის შემთხვევაში მომხმარებელს შეუძლია მიმართოს შესაბამის უფლებამოსილ ორგანოს ან სასამართლოს.",
        "Consumer rights",
        "These terms do not restrict statutory consumer rights. Users may seek assistance from competent authorities or courts."
      ]
    ]
  },

  provider: {
    title: "პარტნიორობის წესები",
    english: "Provider Agreement",
    sections: [
      [
        "1. პარტნიორის დამტკიცება",
        "პარტნიორმა უნდა მიუთითოს სახელი და გვარი, ტელეფონის ნომერი და დადასტურებული ელფოსტა. პროფილის ფოტო არასავალდებულოა. პირადობის დოკუმენტის ატვირთვა არ მოითხოვება. ანგარიშის დამტკიცება არ ნიშნავს პირადობის ოფიციალურ დადასტურებას.",
        "Provider approval",
        "Providers must provide their full name, phone number and verified email address. A profile photo is optional. Identity documents are not required. Account approval does not constitute official identity verification."
      ],
      [
        "2. მომსახურების კანონიერება და უსაფრთხოება",
        "პარტნიორი პასუხისმგებელია მომსახურების უსაფრთხოებაზე, ხარისხზე და კანონიერებაზე. საჭიროების შემთხვევაში მას უნდა ჰქონდეს შესაბამისი ნებართვა, ლიცენზია, დაზღვევა და კვალიფიკაცია.",
        "Safety and lawful operation",
        "Providers are responsible for the safety, quality and legality of their services and must hold any permits, licenses, insurance and qualifications required by applicable law."
      ],
      [
        "3. შეთავაზებების სიზუსტე",
        "ტურის აღწერა, ფოტოები, მარშრუტი, ხელმისაწვდომობა და ფასები უნდა შეესაბამებოდეს რეალურ მომსახურებას. ფოტოებისა და სხვა მასალების გამოყენება დასაშვებია შესაბამისი უფლებების არსებობის შემთხვევაში.",
        "Accurate listings",
        "Descriptions, photographs, itineraries, availability and prices must accurately reflect the actual service. Providers must have the necessary rights to uploaded content."
      ],
      [
        "4. ფასები და დამატებითი ხარჯები",
        "დადასტურებული ჯავშნის ფასის თვითნებური გაზრდა დაუშვებელია. სავალდებულო დამატებითი ხარჯები წინასწარ უნდა იყოს მითითებული. დამატებითი მომსახურება მომხმარებლის შეთანხმებას საჭიროებს.",
        "Prices and additional charges",
        "Providers must not unilaterally increase a confirmed booking price. Mandatory extra charges must be disclosed in advance. Additional services require the customer's agreement."
      ],
      [
        "5. ჯავშნის შესრულება",
        "პარტნიორმა უნდა შეასრულოს შეთანხმებული მომსახურება და დროულად აცნობოს მომხმარებელს მნიშვნელოვანი ცვლილებების ან გაუქმების შესახებ. თანხის დაბრუნების ვალდებულებები განისაზღვრება შეთანხმებითა და მოქმედი კანონით.",
        "Booking fulfillment",
        "Providers must deliver the agreed service and promptly communicate material changes or cancellations. Refund obligations are governed by the agreed terms and applicable law."
      ],
      [
        "6. ტურისტის მონაცემები",
        "ტურისტის საკონტაქტო ინფორმაცია გამოიყენება მხოლოდ შესაბამისი მომსახურების შესრულებისა და სხვა კანონიერი მიზნებისთვის. დაუშვებელია მისი უკანონო გავრცელება ან არასასურველი რეკლამისთვის გამოყენება.",
        "Traveler information",
        "Traveler contact information may only be used for service fulfillment and other lawful purposes. Unauthorized disclosure and unsolicited marketing are prohibited."
      ],
      [
        "7. დარღვევები და სანქციები",
        "ყალბი შეთავაზება, ტურისტის მოტყუება, უსაფრთხოების დარღვევა და შეფასებებით მანიპულირება შეიძლება გახდეს შეთავაზების მოხსნის ან ანგარიშის შეჩერების საფუძველი. სანქცია არ აუქმებს უკვე არსებულ კანონიერ ვალდებულებებს.",
        "Violations and sanctions",
        "Misleading listings, fraud, safety violations and review manipulation may result in listing removal or account suspension. Sanctions do not extinguish existing lawful obligations."
      ]
    ]
  },

  privacy: {
    title: "კონფიდენციალურობის პოლიტიკა",
    english: "Privacy Policy",
    sections: [
      [
        "1. მონაცემების შეგროვება",
        "პლატფორმა ამუშავებს ანგარიშის, საკონტაქტო, ჯავშნის, მიმოწერის, ნებაყოფლობით ატვირთული ფოტოების და ტექნიკური გამოყენების მონაცემებს. პარტნიორობისთვის პირადობის დოკუმენტს არ ვითხოვთ.",
        "Information collected",
        "The platform processes account, contact, booking, messaging, voluntarily uploaded photos and technical usage information. Identity documents are not required for provider applications."
      ],
      [
        "2. დამუშავების მიზნები",
        "მონაცემები გამოიყენება ანგარიშის მართვისთვის, ჯავშნების შესრულებისთვის, კომუნიკაციისთვის, უსაფრთხოებისთვის, მხარდაჭერისა და კანონიერი ვალდებულებების შესრულებისთვის.",
        "Purposes of processing",
        "Information is used for account management, booking fulfillment, communication, security, support and compliance with legal obligations."
      ],
      [
        "3. მონაცემების გაზიარება",
        "მონაცემები საჭიროების ფარგლებში შეიძლება გადაეცეს მომსახურების მიმწოდებლებს, ტექნიკურ და შეტყობინებების მომსახურების კომპანიებს ან კანონით უფლებამოსილ ორგანოებს. მომხმარებლების პერსონალურ მონაცემებს არ ვყიდით.",
        "Information sharing",
        "Information may be shared as necessary with service providers, technical and notification service companies or legally authorized authorities. We do not sell users' personal information."
      ],
      [
        "4. უსაფრთხოება",
        "ვიყენებთ მონაცემებზე წვდომის შეზღუდვას, ავტორიზაციის მექანიზმებსა და უსაფრთხოების კონტროლს. საჯაროდ გამოქვეყნებული შეთავაზებები და ფოტოები სხვა მომხმარებლებისთვის ხილული შეიძლება იყოს.",
        "Security",
        "We use access restrictions, authentication mechanisms and security controls. Public listings and published photos may be visible to other users."
      ],
      [
        "5. შენახვა და წაშლა",
        "მონაცემები ინახება მომსახურების, უსაფრთხოების, დავების განხილვისა და კანონით გათვალისწინებული ვალდებულებებისათვის საჭირო პერიოდის განმავლობაში.",
        "Retention and deletion",
        "Information is retained for the period necessary for service delivery, security, dispute resolution and applicable legal obligations."
      ],
      [
        "6. მომხმარებლის უფლებები",
        "მომხმარებელს კანონით გათვალისწინებულ ფარგლებში შეუძლია მოითხოვოს მონაცემებზე ინფორმაცია, მათი ასლი, გასწორება, წაშლა ან დამუშავების შეზღუდვა, გააპროტესტოს დამუშავება და გაიხმოს თანხმობა, როდესაც დამუშავება თანხმობას ეფუძნება.",
        "User rights",
        "Subject to applicable law, users may request information, access, correction, deletion or restriction, object to processing and withdraw consent where processing is based on consent."
      ]
    ]
  },

  cancellation: {
    title: "გაუქმება და თანხის დაბრუნება",
    english: "Cancellation & Refund Policy",
    sections: [
      [
        "1. გაუქმების პირობები",
        "კონკრეტული მომსახურების გაუქმების პირობები მომხმარებელს ჯავშნის დადასტურებამდე უნდა ეცნობოს. მოქმედებს შეთანხმებული პირობები და კანონით გარანტირებული უფლებები.",
        "Cancellation terms",
        "Service-specific cancellation conditions must be disclosed before booking confirmation. Agreed conditions and statutory rights apply."
      ],
      [
        "2. ტურისტის მიერ გაუქმება",
        "მომხმარებელს შეუძლია მოითხოვოს ჯავშნის გაუქმება. შესაძლო გადასახადი ან დასაბრუნებელი თანხა განისაზღვრება წინასწარ გაცნობილი კანონიერი პირობებით.",
        "Traveler cancellation",
        "Travelers may request booking cancellation. Any applicable fee or refund is determined by lawful conditions disclosed in advance."
      ],
      [
        "3. პარტნიორის მიერ გაუქმება",
        "პარტნიორმა გაუქმების შესახებ დროულად უნდა აცნობოს ტურისტს და შეასრულოს შეთანხმებული და კანონით გათვალისწინებული თანხის დაბრუნების ვალდებულებები.",
        "Provider cancellation",
        "Providers must promptly notify travelers of cancellations and fulfill applicable contractual and statutory refund obligations."
      ],
      [
        "4. გადახდები",
        "თუ თანხა უშუალოდ პარტნიორს გადაეცა, თანხის დაბრუნების საკითხი განიხილება გადახდის მიმღებთან. პლატფორმას შეგიძლია მიმართო საკითხის განხილვაში დახმარებისთვის.",
        "Payments",
        "Where payment was made directly to a provider, refund requests are handled with the payment recipient. The platform may be contacted for assistance."
      ],
      [
        "5. კანონით დაცული უფლებები",
        "გაუქმების პირობები არ აუქმებს მომხმარებლის კანონით მინიჭებულ უფლებებს. განსაზღვრულ თარიღთან დაკავშირებულ ზოგიერთ მომსახურებაზე ხელშეკრულებიდან გასვლის უფლების განსხვავებული წესები შეიძლება მოქმედებდეს.",
        "Statutory rights",
        "Cancellation conditions do not override statutory consumer rights. Different withdrawal rules may apply to certain date-specific services."
      ]
    ]
  }
};

export type LegalDocumentType = keyof typeof documents;

export default function LegalDocument({
  type,
}: {
  type: LegalDocumentType;
}) {
  const doc = documents[type];

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-12 text-slate-200 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="text-sm font-bold text-cyan-400"
        >
          Georgia Gateway Hub
        </Link>

        <header className="my-8 rounded-3xl border border-cyan-500/20 bg-slate-900 p-6 sm:p-8">
          <h1 className="text-3xl font-black text-white">
            {doc.title}
          </h1>

          <p className="mt-2 text-xl text-cyan-300">
            {doc.english}
          </p>

          <p className="mt-4 text-sm text-amber-300">
            სამუშაო ვერსია / Draft 1.0
          </p>
        </header>

        <nav className="mb-8 flex flex-wrap gap-3 text-sm font-bold text-cyan-400">
          <Link href="/terms">Terms</Link>
          <Link href="/provider-agreement">Provider Agreement</Link>
          <Link href="/privacy-policy">Privacy Policy</Link>
          <Link href="/cancellation-policy">Cancellation Policy</Link>
        </nav>

        <div className="space-y-5">
          {doc.sections.map(([kaTitle, ka, enTitle, en], index) => (
            <section
              key={index}
              className="rounded-2xl border border-white/10 bg-slate-900 p-6"
            >
              <div lang="ka">
                <h2 className="text-lg font-bold text-white">
                  {kaTitle}
                </h2>
                <p className="mt-3 leading-relaxed">
                  {ka}
                </p>
              </div>

              <div
                lang="en"
                className="mt-5 border-t border-white/10 pt-5"
              >
                <h3 className="font-bold text-cyan-300">
                  {enTitle}
                </h3>

                <p className="mt-2 leading-relaxed text-slate-400">
                  {en}
                </p>
              </div>
            </section>
          ))}
        </div>

        <section className="mt-8 rounded-2xl border border-white/10 bg-slate-900 p-6">
          <h2 className="text-lg font-bold text-white">
            Contact / კონტაქტი
          </h2>

          <p className="mt-3">Georgia Gateway Hub</p>

          <a
            href="mailto:nanaasatiani68@gmail.com"
            className="break-all text-cyan-400"
          >
            nanaasatiani68@gmail.com
          </a>

          <p className="mt-2 text-slate-400">
            georgiagatewayhub.com
          </p>
        </section>
      </div>
    </main>
  );
}