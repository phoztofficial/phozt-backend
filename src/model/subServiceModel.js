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
    ===================================================== */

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