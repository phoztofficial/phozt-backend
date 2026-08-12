// [SERVER] model/servicePageModel.js
import mongoose from 'mongoose';
const ServicePageSchema = new mongoose.Schema(
  {
    /* =====================
       TAB 1: BASIC INFO
    ====================== */
    basicInfo: {
      pageTitle: {
        type: String,
        required: true,
      },
      slugUrl: {
        type: String,
        unique: true,
      },
      h1Description: {
        type: String,
      },
      status: {
        type: String,
        enum: ["Published", "Draft", "Inactive"],
        default: "Published",
      },
      location: {
        type: String,
        default: "",
      },
      bannerImage: {
        type: String,
        default: "",
      },
    },

    /* =====================
       TAB 2: CONTENT
    ====================== */
    content: {
      mainHeading: { type: String, default: '' },
      mainTitle: { type: String, default: '' },
      mainDescription: { type: String, default: '' },
      subDescription: { type: String, default: '' },
      sections: [
        {
          heading: { type: String, default: '' },
          paragraph: { type: String, default: '' },
          points: { type: [String], default: [] },
        },
      ],
    },

    /* =====================
       GALLERY
    ====================== */
    gallery: {
      sectionTitle: { type: String, default: "Gallery" },
      images: {
        type: [
          {
            url: { type: String, default: "" },
            caption: { type: String, default: "" },
          },
        ],
        default: [],
      },
    },

    /* =====================
       TAB 3: SEO
    ====================== */
    seo: {
      metaTitle: String,
      metaDescription: String,
      focusedKeyword: String,
      ogImage: String,
      seoContentHtml: String,
    },

    /* =====================
       TAB 4: INTERNAL LINKS
    ====================== */
    internalLinks: {
      linkPairs: [
        {
          blockName: String,
          linkUrl: String,
        },
      ],
    },

    /* =====================
       MAIN LINKS — PAGE-LEVEL PER-CITY URL OVERRIDES
    ====================== */
    // Lets a single (usually GENERIC) ServicePage send each city to a
    // different page URL entirely — distinct from packages[].cityLinks
    // below, which is per-package, not per-page. Populated from the
    // admin's "Main Links" tab. Field name is `cityId` (not `city`) to
    // match exactly what AddNewServicePage.jsx sends.
    mainLinks: {
      type: [
        {
          cityId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "City",
            required: true,
          },
          slugUrl: {
            type: String,
            required: true,
            trim: true,
          },
        },
      ],
      default: [],
    },

    /* =====================
       TAB 5: OTHER VENDORS
    ====================== */
    otherVendors: [
      {
        title: String,
        selectedService: String,
        searchQuery: { type: String, default: "" },
        isMain: { type: Boolean, default: false },
        vendors: [
          {
            studioName: String,
            studioDescription: String,
            eventLocation: String,
            rating: String,
            pricing: String,
            area: String,
            vendorSlug: String,
            services: [String],
            portfolioImages: [String],
            selected: { type: Boolean, default: false },
            isPremium: { type: Boolean, default: false },
            registeredVendor: {
              type: mongoose.Schema.Types.ObjectId,
              ref: 'Vendor',
              default: null,
            },
          },
        ],
      },
    ],

    /* =====================
       TAB 6: REVIEWS
    ====================== */
    reviews: [
      {
        reviewerName: String,
        reviewerContent: String,
        rating: { type: Number, min: 1, max: 5 },
        display: { type: Boolean, default: true },
        pageLocation: {
          type: String,
          enum: ["home", "service", "city"],
        },
      },
    ],

    /* =====================
       TAB 7: TOP SEARCHES
    ====================== */
    topSearches: [String],

    /* =====================
       TAB 8: FAQS
    ====================== */
    faqs: [
      {
        question: { type: String, default: "" },
        answer: { type: String, default: "" },
        display: { type: Boolean, default: true },
        sortOrder: { type: Number, default: 0 },
      },
    ],

    /* =====================
       TAB 9: RATING SCHEMA
    ====================== */
    ratingSchema: {
      enabled: { type: Boolean, default: true },
      schemaType: {
        type: String,
        enum: ["Service", "LocalBusiness", "Organization"],
        default: "Service",
      },
      itemName: { type: String, default: "" },
      description: { type: String, default: "" },
      ratingValue: { type: Number, min: 1, max: 5, default: null },
      reviewCount: { type: Number, min: 0, default: null },
      bestRating: { type: Number, min: 1, max: 5, default: 5 },
      worstRating: { type: Number, min: 1, max: 5, default: 1 },
    },

    /* =====================
       TAB 10: PRICING PACKAGES
    ====================== */
    pricingPackages: {
      sectionTitle: { type: String, default: "" },
      description: { type: String, default: "" },
      packages: [
        {
          title: { type: String, default: "" },
          subtitle: { type: String, default: "" },
          priceRange: { type: String, default: "" },
          buttonText: { type: String, default: "BOOK NOW" },
          rows: [
            {
              label: { type: String, default: "" },
              values: { type: [String], default: [] },
            },
          ],
        },
      ],
    },

    /* =====================
       TAB 11: LEGACY / HERO
    ====================== */
    slug: { type: String },
    navLabel: { type: String },
    hero: {
      heading: String,
      subheading: String,
      searchPlaceholder: String,
      defaultLocation: String,
    },
    trustBadges: [
      {
        icon: String,
        value: String,
        label: String,
      },
    ],

    packagesSection: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
    },

    // Legacy top-level fields — still respected if sent directly
    packagesSectionTitle: { type: String, default: "" },
    packagesSectionDescription: { type: String, default: "" },

    /* =====================
       SERVICE CARDS (internal field name: `packages`,
       admin-facing label: "Service Cards", was "Event Packages")
    ====================== */
    packages: [
      {
        category: { type: String, default: "" },
        icon: { type: String, default: "" },
        title: { type: String, default: "" },
        description: { type: String, default: "" },
        eventsCount: { type: String, default: "" },
        durationRange: { type: String, default: "" },
        startingPrice: { type: String, default: "" },
        includedServices: { type: [String], default: [] },
        rating: { type: Number, default: 4.9 },
        reviewCount: { type: Number, default: 0 },
        buttonOneText: { type: String, default: "Explore Packages" },
        buttonTwoText: { type: String, default: "Get Free Quote" },
        whatsapp: { type: Boolean, default: true },

        // Fallback URL — used when the selected city has no entry in
        // cityLinks below (or no city is selected at all).
        linkedSlugUrl: { type: String, default: "" },

        // Per-city overrides for "Explore Packages". Field name is
        // `cityId` (not `city`) — matches exactly what
        // AddNewServicePage.jsx's addCityLink/updateCityLink send.
        cityLinks: {
          type: [
            {
              cityId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "City",
                required: true,
              },
              slugUrl: {
                type: String,
                required: true,
                trim: true,
              },
            },
          ],
          default: [],
        },
      },
    ],

    /* =====================
       TAB 12: LINKED SUB SERVICES
    ====================== */
    selectedServices: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SubService",
      },
    ],

    /* =====================
       CONTENT TIMESTAMP
    ====================== */
    contentLastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const ServicePage =
  mongoose.models.ServicePage ||
  mongoose.model("ServicePage", ServicePageSchema);

export default ServicePage;