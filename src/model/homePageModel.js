// import mongoose from 'mongoose';

// const HomePageSchema = new mongoose.Schema(
//   {
//     /* =====================
//        TAB 1: BASIC INFO
//     ====================== */
//     basicInfo: {
//       pageTitle: {
//         type: String,
//         required: true,
//       },
//       slugUrl: {
//         type: String,
//         unique: true,
//       },

//       h1Description: {
//         type: String,
//       },
//       status: {
//         type: String,
//         enum: ['Published', 'Draft', 'Inactive'],
//         default: 'Published',
//       },
//       location: {
//         type: String,
//         default: '',
//       },
//       bannerImage: {
//         type: String,
//         default: '',
//       },
//     },

//     /* =====================
//        TAB 2: CONTENT
//     ====================== */
//     content: {
//       // Page intro
//       mainHeading: {
//         type: String,
//         default: '',
//       },
//       mainTitle: {
//         type: String,
//         default: '',
//       },
//       mainDescription: {
//         type: String,
//         default: '',
//       },
//       subDescription: {
//         type: String,
//         default: '',
//       },

//       // Repeatable content sections
//       sections: [
//         {
//           heading: {
//             type: String,
//             default: '',
//           },
//           paragraph: {
//             type: String,
//             default: '',
//           },
//           points: {
//             type: [String],
//             default: [],
//           },
//         },
//       ],
//     },

//     /* =====================
//        TAB 3: SEO
//     ====================== */
//     seo: {
//       metaTitle: String,
//       metaDescription: String,
//       focusedKeyword: String,
//     },

//     /* =====================
//        TAB 4: BLOCKS (CARDS)
//     ====================== */
//     blocks: [
//       {
//         serviceName: String,
//         serviceDescription: String,
//         linkPage: {
//           type: String,
//           default: '',
//         },
//         imageUrl: {
//           type: String,
//           default: '',
//         },
//       },
//     ],

//     /* =====================
//        TAB 5: INTERNAL LINKS
//     ====================== */
//     internalLinks: {
//       linkPairs: [
//         {
//           blockName: String,
//           linkUrl: String,
//         },
//       ],
//     },

//     /* =====================
//        TAB 6: OTHER VENDORS (ENHANCED WITH ALL UI FIELDS)
//     ====================== */
//     otherVendors: [
//       {
//         title: String,
//         selectedService: String,
//         searchQuery: {
//           type: String,
//           default: '',
//         },
//         vendors: [
//           {
//             // Basic Info from UI
//             studioName: String, // From studioName field
//             studioDescription: String, // From studioDescription field
//             eventLocation: String, // From eventLocation field (L1)
//             rating: String, // From rating field (L2) - string for "4.6"
//             pricing: String, // From pricing field (I3) - "0-3k", "3k-6k", etc.
//             area: String, // From area field (I4)
//             vendorSlug: String,
//             // Services array (4 services from UI)
//             services: [String],

//             // Portfolio Images (5 images shown in UI)
//             portfolioImages: [String],

//             // Original fields
//             selected: {
//               type: Boolean,
//               default: false,
//             },
//           },
//         ],
//       },
//     ],

//     /* =====================
//        TAB 7: REVIEWS
//     ====================== */
//     reviews: [
//       {
//         reviewerName: String,
//         reviewerContent: String,
//         rating: {
//           type: Number,
//           min: 1,
//           max: 5,
//         },
//         display: {
//           type: Boolean,
//           default: true,
//         },
//         pageLocation: {
//           type: String,
//           enum: ['home', 'service', 'city'],
//         },
//       },
//     ],

//     /* =====================
//        TAB 8: TOP SEARCHES
//     ====================== */
//     topSearches: [String],

//     contentLastUpdated: {
//       type: Date,
//       default: Date.now,
//     },
//   },
//   {
//     timestamps: true,
//   }
// );

// export default mongoose.model('HomePage', HomePageSchema);


import mongoose from 'mongoose';

const HomePageSchema = new mongoose.Schema(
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
        enum: ['Published', 'Draft', 'Inactive'],
        default: 'Published',
      },
      location: {
        type: String,
        default: '',
      },
      bannerImage: {
        type: String,
        default: '',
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
    },

    /* =====================
       TAB 4: BLOCKS (CARDS)
    ====================== */
    blocks: [
      {
        serviceName: String,
        serviceDescription: String,
        linkPage: {
          type: String,
          default: '',
        },
        imageUrl: {
          type: String,
          default: '',
        },
      },
    ],

    /* =====================
       TAB 5: INTERNAL LINKS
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
       TAB 6: OTHER VENDORS (ENHANCED WITH ALL UI FIELDS)
    ====================== */
    otherVendors: [
      {
        title: String,
        selectedService: String,
        searchQuery: {
          type: String,
          default: '',
        },
        vendors: [
          {
            // Basic Info from UI
            studioName: String, // From studioName field
            studioDescription: String, // From studioDescription field
            eventLocation: String, // From eventLocation field (L1)
            rating: String, // From rating field (L2) - string for "4.6"
            pricing: String, // From pricing field (I3) - "0-3k", "3k-6k", etc.
            area: String, // From area field (I4)
            vendorSlug: String,
            // Services array (4 services from UI)
            services: [String],

            // Portfolio Images (5 images shown in UI)
            portfolioImages: [String],

            // Original fields
            selected: {
              type: Boolean,
              default: false,
            },
            
            // New fields
            isPremium: {
              type: Boolean,
              default: false,
            },
            registeredVendor: {
               type: String,
              ref: 'Vendor', // Reference to Vendor model if you have one
              default: null,
            },
          },
        ],
      },
    ],

    /* =====================
       TAB 7: REVIEWS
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
          enum: ['home', 'service', 'city'],
        },
      },
    ],

    /* =====================
       TAB 8: TOP SEARCHES
    ====================== */
    topSearches: [String],

    /* =====================
       TAB 9: FAQS
    ====================== */
    faqs: [
      {
        question: {
          type: String,
          default: '',
        },
        answer: {
          type: String,
          default: '',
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
       TAB 10: RATING SCHEMA
    ====================== */
    ratingSchema: {
      enabled: {
        type: Boolean,
        default: true,
      },
      schemaType: {
        type: String,
        enum: ['LocalBusiness', 'Organization', 'Service'],
        default: 'LocalBusiness',
      },
      itemName: {
        type: String,
        default: '',
      },
      description: {
        type: String,
        default: '',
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

    contentLastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('HomePage', HomePageSchema);
