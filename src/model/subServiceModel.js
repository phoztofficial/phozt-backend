import mongoose from "mongoose";

const { Schema } = mongoose;

/* =========================================================
   SUB SERVICE SCHEMA
========================================================= */

const subServiceSchema = new Schema(
  {
    /* =====================================================
       CARD / SUB-SERVICE INFORMATION
    ===================================================== */

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
    },

    category: {
      type: String,
      default: "",
      trim: true,
    },

    image: {
      type: String,
      default: "",
    },

    eventCount: {
      type: String,
      default: "",
    },

    duration: {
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
      value: {
        type: Number,
        default: 0,
      },

      reviews: {
        type: Number,
        default: 0,
      },
    },

    buttonTitle: {
      type: String,
      default: "Explore Packages",
    },

    buttonUrl: {
      type: String,
      default: "",
    },

    active: {
      type: Boolean,
      default: true,
    },

    /* =====================================================
       NAVIGATION
    ===================================================== */

    navigationService: {
      type: Schema.Types.ObjectId,
      ref: "NavigationService",
      default: null,
    },

    /* =====================================================
       BASIC INFO — DETAIL PAGE
    ===================================================== */

    basicInfo: {
      pageTitle: {
        type: String,
        default: "",
      },

      slugUrl: {
        type: String,
        default: "",
        trim: true,
        lowercase: true,
      },

      h1: {
        type: String,
        default: "",
      },

      h1Description: {
        type: String,
        default: "",
      },

      bannerImage: {
        type: String,
        default: "",
      },

      status: {
        type: String,
        enum: ["Draft", "Published"],
        default: "Draft",
      },
    },

    /* =====================================================
       CONTENT
    ===================================================== */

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

      sections: {
        type: Schema.Types.Mixed,
        default: [],
      },
    },

    /* =====================================================
       SEO
    ===================================================== */

    seo: {
      metaTitle: {
        type: String,
        default: "",
      },

      metaDescription: {
        type: String,
        default: "",
      },

      keywords: {
        type: [String],
        default: [],
      },

      canonicalUrl: {
        type: String,
        default: "",
      },

      ogTitle: {
        type: String,
        default: "",
      },

      ogDescription: {
        type: String,
        default: "",
      },

      ogImage: {
        type: String,
        default: "",
      },
    },

    /* =====================================================
       INTERNAL LINKS

       ⚠️ HEADS UP — SEPARATE MISMATCH, WORTH CHECKING TOO:

       The admin form (AddNewSubServicePage.jsx) now sends
       internalLinks in the SAME shape as the Service Page form:

           { blockName: "", urls: [], linkBlocks: [] }

       ...but this schema still expects the OLD shape:

           { linkPairs: [{ blockName, linkUrl }] }

       That means internalLinks saved from the Sub Service admin
       form will ALSO be silently stripped by Mongoose right now,
       for the exact same reason reviews were. If your frontend
       package details page reads `internalLinks.linkPairs` (as
       PackageDetailPage.jsx currently does), links added from the
       admin panel won't show up either.

       You'll want to either:
       (a) change this schema's internalLinks shape to match
           { blockName, urls, linkBlocks }, and update
           PackageDetailPage.jsx's linkPairs logic to match, OR
       (b) keep this schema as-is and have the SubService admin
           controller/adapter convert { blockName, urls, linkBlocks }
           back into { linkPairs: [...] } before saving.

       Left AS-IS below (unchanged) since it wasn't the focus of
       this fix — flagging so it doesn't surprise you next.
    ===================================================== */

    internalLinks: {
      linkPairs: {
        type: [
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
        default: [],
      },
    },

    /* =====================================================
       PRICING PACKAGES
    ===================================================== */

    pricingPackages: {
      type: Schema.Types.Mixed,
      default: [],
    },

    /* =====================================================
       REVIEWS
       ---------------------------------------------------
       FIX: renamed from `detailReviews` to `reviews` to match
       the key the admin form (AddNewSubServicePage.jsx) actually
       sends in dataToSend.reviews. Also added `pageLocation` so
       reviews tagged "Subservice Page" in the admin's Reviews tab
       (ServiceReviews.jsx) are no longer stripped on save — a
       Mongoose subdocument schema silently drops any property
       that isn't explicitly declared here.

       `detailReviews` is kept below (deprecated) purely so any
       reviews saved under the old field name aren't lost. It is
       no longer written to by the current admin form. If you have
       existing data there, migrate it into `reviews` once and then
       feel free to drop this field.
    ===================================================== */

    reviews: {
      type: [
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
            default: 5,
          },

          // 'home' | 'service' | 'city' | 'subservice'
          // Matches ServiceReviews.jsx's LOCATION_OPTIONS values.
          pageLocation: {
            type: String,
            enum: ["home", "service", "city", "subservice"],
            default: "home",
          },

          display: {
            type: Boolean,
            default: true,
          },
        },
      ],
      default: [],
    },

    // DEPRECATED — no longer written to by the admin form.
    // Kept only so pre-existing data isn't lost on schema change.
    detailReviews: {
      type: [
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
            default: 5,
          },

          display: {
            type: Boolean,
            default: true,
          },
        },
      ],
      default: [],
    },

    /* =====================================================
       ARTICLES
    ===================================================== */

    articles: [
      {
        type: Schema.Types.ObjectId,
        ref: "Article",
      },
    ],

    /* =====================================================
       FAQS
    ===================================================== */

    faqs: {
      type: Schema.Types.Mixed,
      default: [],
    },

    /* =====================================================
       RATING SCHEMA
    ===================================================== */

    ratingSchema: {
      type: Schema.Types.Mixed,
      default: {},
    },

    /* =====================================================
       GALLERY
    ===================================================== */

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
  },
  {
    timestamps: true,
  }
);

/* =========================================================
   INDEXES
========================================================= */

subServiceSchema.index({
  "basicInfo.slugUrl": 1,
});

subServiceSchema.index({
  navigationService: 1,
});

subServiceSchema.index({
  active: 1,
});

subServiceSchema.index({
  "basicInfo.status": 1,
});

/* =========================================================
   MODEL
========================================================= */

const SubService =
  mongoose.models.SubService ||
  mongoose.model("SubService", subServiceSchema);

export default SubService;