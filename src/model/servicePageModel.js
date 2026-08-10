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
      // Page intro
      mainHeading: {
        type: String,
        default: '',
      },
      mainTitle: {
        type: String,
        default: '',
      },
      mainDescription: {
        type: String,
        default: '',
      },
      subDescription: {
        type: String,
        default: '',
      },

      // Repeatable content sections
      sections: [
        {
          heading: {
            type: String,
            default: '',
          },
          paragraph: {
            type: String,
            default: '',
          },
          points: {
            type: [String],
            default: [],
          },
        },
      ],
    },

    /* =====================
       TAB 3: SEO
    ====================== */
    seo: {
      metaTitle: String,
      metaDescription: String,
      focusedKeyword: String,
      ogImage: String,
      seoContentHtml: String, // rich text block at bottom of page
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
       TAB 5: OTHER VENDORS (UPDATED TO MATCH HOMEPAGE)
    ====================== */
    otherVendors: [
      {
        title: String,
        selectedService: String,
        searchQuery: {
          type: String,
          default: "",
        },
        isMain: {
          type: Boolean,
          default: false,
        },
        vendors: [
          {
            // Basic Info from UI
            studioName: String,        // From studioName field
            studioDescription: String, // From studioDescription field
            eventLocation: String,     // From eventLocation field (L1)
            rating: String,            // From rating field (L2) - string for "4.6"
            pricing: String,           // From pricing field (I3) - "0-3k", "3k-6k", etc.
            area: String,              // From area field (I4)
            vendorSlug: String,  
            
            // Services array (4 services from UI)
            services: [String],
            
            // Portfolio Images (5 images shown in UI)
            portfolioImages: [String],
            
            // Original selection field
            selected: {
              type: Boolean,
              default: false,
            },
            
            // New fields added to match HomePageSchema
            isPremium: {
              type: Boolean,
              default: false,
            },
            registeredVendor: {
              type: mongoose.Schema.Types.ObjectId, // Updated to proper ObjectId reference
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
        rating: {
          type: Number,
          min: 1,
          max: 5,
        },
        display: {
          type: Boolean,
          default: true,
        },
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
        question: {
          type: String,
          default: "",
        },
        answer: {
          type: String,
          default: "",
        },
        display: {
          type: Boolean,
          default: true,
        },
        sortOrder: {
          type: Number,
          default: 0,
        },
      },
    ],

    /* =====================
       TAB 9: RATING SCHEMA
    ====================== */
    ratingSchema: {
      enabled: {
        type: Boolean,
        default: true,
      },
      schemaType: {
        type: String,
        enum: ["Service", "LocalBusiness", "Organization"],
        default: "Service",
      },
      itemName: {
        type: String,
        default: "",
      },
      description: {
        type: String,
        default: "",
      },
      ratingValue: {
        type: Number,
        min: 1,
        max: 5,
        default: null,
      },
      reviewCount: {
        type: Number,
        min: 0,
        default: null,
      },
      bestRating: {
        type: Number,
        min: 1,
        max: 5,
        default: 5,
      },
      worstRating: {
        type: Number,
        min: 1,
        max: 5,
        default: 1,
      },
    },

    /* =====================
       TAB 10: PRICING PACKAGES
    ====================== */
    pricingPackages: {
      sectionTitle: {
        type: String,
        default: "",
      },
      description: {
        type: String,
        default: "",
      },
      packages: [
        {
          title: {
            type: String,
            default: "",
          },
          subtitle: {
            type: String,
            default: "",
          },
          priceRange: {
            type: String,
            default: "",
          },
          buttonText: {
            type: String,
            default: "BOOK NOW",
          },
          rows: [
            {
              label: {
                type: String,
                default: "",
              },
              values: {
                type: [String],
                default: [],
              },
            },
          ],
        },
      ],
    },

    /* =====================
       TAB 11: LEGACY / HERO & CATEGORY PACKAGES
    ====================== */
    slug: {
      type: String,
    },
    navLabel: {
      type: String,
    },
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

    /* =====================
       TAB 11: LEGACY / HERO & CATEGORY PACKAGES
    ====================== */

    // NEW — dynamic heading/description for the packages section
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
      title: {
        type: String,
        default: "",
      },
      description: {
        type: String,
        default: "",
      },
    },
         // unchanged
    packages: [
      {
        category: {
          type: String,
          default: "",
        },

        icon: {
          type: String,
          default: "",
        },

        title: {
          type: String,
          default: "",
        },

        description: {
          type: String,
          default: "",
        },

        eventsCount: {
          type: String,
          default: "",
        },

        durationRange: {
          type: String,
          default: "",
        },

        startingPrice: {
          type: String,
          default: "",
        },

        includedServices: {
          type: [String],
          default: [],
        },

        rating: {
          type: Number,
          default: 4.9,
        },

        reviewCount: {
          type: Number,
          default: 0,
        },

        buttonOneText: {
          type: String,
          default: "Explore Packages"
        },

        buttonTwoText: {
          type: String,
          default: "Get Free Quote"
        },

        whatsapp: {
          type: Boolean,
          default: true
        },

        // NEW — slugUrl of the service/subservice page that
        // "Explore Packages" should link to (e.g. basicInfo.slugUrl
        // of a ServicePage document, or a SubService's slug).
        // Set by the admin when creating/editing a package.
        linkedSlugUrl: {
          type: String,
          default: "",
        },
      }
    ],

    // Selected Sub Services
    /* =====================
       TAB 12: LINKED SUB SERVICES
    ====================== */

    // Selected Sub Services
    selectedServices: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SubService"
      }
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

// Prevents model overwrite during hot reloads and exports standard CommonJS module
// Prevent model overwrite during Next.js / Nodemon hot reload
const ServicePage =
  mongoose.models.ServicePage ||
  mongoose.model("ServicePage", ServicePageSchema);

export default ServicePage;