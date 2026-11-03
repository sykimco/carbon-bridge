import type { Listing } from './types';

export const isListingVisible = (listing: Listing) => listing.visibility !== '비공개';

export const isListingMarketable = (listing: Listing) =>
  isListingVisible(listing) && listing.status === '모집 중';
