import mongoose from "mongoose";

const ServicePageSchema = new mongoose.Schema(
  {
    /* =========================================================
       TAB 1: BASIC INFO
    ========================================================= */
    basicInfo: {
      pageTitle: {
        type: String,
        required: true,
        trim: true,
      },

      slugUrl: {
        type: String,
        unique: true,
        trim: true,
      },

      h1Description: {
        type: String,
        default: "",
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

    /* =========================================================
       TAB 2: CONTENT
    ========================================================= */
    content: {
      mainHeading: {
        type: String,
        default: "",
      },

      mainTitle: {
        type: String,
        default: "",
      },

      mainDescription: {
        type: String,
        default: "",
      },

      subDescription: {
        type: String,
        default: "",
      },

      sections: [
        {
          heading: {
            type: String,
            default: "",
          },

          paragraph: {
            type: String,
            default: "",
          },

          points: {
            type: [String],
            default: [],
          },
        },
      ],
    },

    /* =========================================================
       GALLERY
    ========================================================= */
    gallery: {
      sectionTitle: {
        type: String,
        default: "Gallery",
      },

      images: {
        type: [
          {
            url: {
              type: String,
              default: "",
            },

            caption: {
              type: String,
              default: "",
            },
          },
        ],

        default: [],
      },
    },

    /* =========================================================
       TAB 3: SEO
    ========================================================= */
    seo: {
      metaTitle: {
        type: String,
        default: "",
      },

      metaDescription: {
        type: String,
        default: "",
      },

      focusedKeyword: {
        type: String,
        default: "",
      },

      ogImage: {
        type: String,
        default: "",
      },

      seoContentHtml: {
        type: String,
        default: "",
      },
    },

    /* =========================================================
       TAB 4: INTERNAL LINKS
    ========================================================= */
    internalLinks: {
      linkPairs: [
        {
          blockName: {
            type: String,
            default: "",
          },

          linkUrl: {
            type: String,
            default: "",
          },
        },
      ],
    },

    /* =========================================================
       MAIN LINKS
       
       PAGE-LEVEL PER-CITY URL OVERRIDES

       Example:
       mainLinks: [
         {
           cityId: ObjectId("..."),
           slugUrl: "/bangalore/event-management"
         }
       ]

       IMPORTANT:
       - Page-level URL uses `slugUrl`
       - Package-level URL uses `linkedSlugUrl`
    ========================================================= */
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

    /* =========================================================
       TAB 5: OTHER VENDORS
    ========================================================= */
    otherVendors: [
      {
        title: {
          type: String,
          default: "",
        },

        selectedService: {
          type: String,
          default: "",
        },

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
            studioName: {
              type: String,
              default: "",
            },

            studioDescription: {
              type: String,
              default: "",
            },

            eventLocation: {
              type: String,
              default: "",
            },

            rating: {
              type: String,
              default: "",
            },

            pricing: {
              type: String,
              default: "",
            },

            area: {
              type: String,
              default: "",
            },

            vendorSlug: {
              type: String,
              default: "",
            },

            services: {
              type: [String],
              default: [],
            },

            portfolioImages: {
              type: [String],
              default: [],
            },

            selected: {
              type: Boolean,
              default: false,
            },

            isPremium: {
              type: Boolean,
              default: false,
            },

            registeredVendor: {
              type: mongoose.Schema.Types.ObjectId,
              ref: "Vendor",
              default: null,
            },
          },
        ],
      },
    ],

    /* =========================================================
       TAB 6: REVIEWS
    ========================================================= */
    reviews: [
      {
        reviewerName: {
          type: String,
          default: "",
        },

        reviewerContent: {
          type: String,
          default: "",
        },

        rating: {
          type: Number,
          min: 1,
          max: 5,
          default: 5,
        },

        display: {
          type: Boolean,
          default: true,
        },

        pageLocation: {
          type: String,
          enum: ["home", "service", "city"],
          default: "service",
        },
      },
    ],

    /* =========================================================
       TAB 7: TOP SEARCHES
    ========================================================= */
    topSearches: {
      type: [String],
      default: [],
    },

    /* =========================================================
       TAB 8: FAQS
    ========================================================= */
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

    /* =========================================================
       TAB 9: RATING SCHEMA
    ========================================================= */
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

    /* =========================================================
       TAB 10: PRICING PACKAGES
    ========================================================= */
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

    /* =========================================================
       TAB 11: LEGACY / HERO
    ========================================================= */
    slug: {
      type: String,
      default: "",
    },

    navLabel: {
      type: String,
      default: "",
    },

    hero: {
      heading: {
        type: String,
        default: "",
      },

      subheading: {
        type: String,
        default: "",
      },

      searchPlaceholder: {
        type: String,
        default: "",
      },

      defaultLocation: {
        type: String,
        default: "",
      },
    },

    trustBadges: [
      {
        icon: {
          type: String,
          default: "",
        },

        value: {
          type: String,
          default: "",
        },

        label: {
          type: String,
          default: "",
        },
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

    /* =========================================================
       LEGACY TOP-LEVEL PACKAGE SECTION FIELDS
    ========================================================= */
    packagesSectionTitle: {
      type: String,
      default: "",
    },

    packagesSectionDescription: {
      type: String,
      default: "",
    },

    /* =========================================================
       SERVICE CARDS / EVENT PACKAGES
       
       Internal field name:
       `packages`

       Admin-facing label:
       "Service Cards"
    ========================================================= */
    packages: [
      {
        /* =====================================================
           BASIC PACKAGE INFORMATION
        ===================================================== */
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
          default: "Explore Packages",
        },

        buttonTwoText: {
          type: String,
          default: "Get Free Quote",
        },

        whatsapp: {
          type: Boolean,
          default: true,
        },

        /* =====================================================
           DEFAULT / FALLBACK URL

           Used when there is no city-specific URL.

           Example:
           linkedSlugUrl:
             "/wedding-event-packages"
        ===================================================== */
        linkedSlugUrl: {
          type: String,
          default: "",
          trim: true,
        },

        /* =====================================================
           PER-CITY PACKAGE URLS

           Example:

           cityLinks: [
             {
               cityId: ObjectId("..."),
               linkedSlugUrl:
                 "/bangalore/wedding-event-packages"
             },

             {
               cityId: ObjectId("..."),
               linkedSlugUrl:
                 "/mumbai/wedding-event-packages"
             }
           ]

           IMPORTANT:
           This field MUST remain `linkedSlugUrl`.

           Do not change it to `slugUrl`.
        ===================================================== */
        cityLinks: {
          type: [
            {
              cityId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "City",
                required: true,
              },

              linkedSlugUrl: {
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

    /* =========================================================
       TAB 12: LINKED SUB SERVICES
    ========================================================= */
    selectedServices: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SubService",
      },
    ],

    /* =========================================================
       CONTENT TIMESTAMP
    ========================================================= */
    contentLastUpdated: {
      type: Date,
      default: Date.now,
    },
  },

  {
    timestamps: true,
  }
);

/* =============================================================
   MODEL
============================================================= */

const ServicePage =
  mongoose.models.ServicePage ||
  mongoose.model("ServicePage", ServicePageSchema);

export default ServicePage;