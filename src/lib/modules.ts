export const modules = {
  jobs: { title: 'Jobs', table: 'jobs', cats: ['Full-time','Part-time','Work from home'], price: 'Salary' },
  market: { title: 'Buy and sell', table: 'marketplace_listings', cats: ['Electronics','Vehicles','Furniture','Other'], price: 'Price' },
  deals: { title: 'Deals', table: 'deals', cats: ['Food','Shopping','Services','Other'], price: 'Offer price' },
  services: { title: 'Services', table: 'services', cats: ['Electrician','Mechanic','Plumber','Tutor','Computer operator','Photographer','Repair'], price: 'Starting rate' },
  lost: { title: 'Lost and found', table: 'lost_found', cats: ['Lost','Found'], price: '' },
  community: { title: 'Community', table: 'community_posts', cats: ['Update','Question','Event'], price: '' },
} as const;
export type Key = keyof typeof modules;
