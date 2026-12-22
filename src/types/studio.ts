export type StudioPillar = 'home' | 'culling' | 'delivery' | 'studio' | 'business' | 'automations';

export type DeliverySubTab = 'galleries' | 'facematch' | 'store' | 'lab';
export type StudioSubTab = 'albums' | 'invitations' | 'portfolio' | 'booking' | 'shotlist';
export type BusinessSubTab = 'pipeline' | 'quotes' | 'contracts' | 'crew';

export type GalleryAccessMode = 'public' | 'pin' | 'password';

export interface GalleryComment {
  id: string;
  frameId: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface ClientGallery {
  id: string;
  shootId: string;
  title: string;
  clientName: string;
  eventDate: string;
  coverSrc: string;
  frameIds: string[];
  selectedFrameIds: string[];
  accessMode: GalleryAccessMode;
  pinCode: string;
  selectionLimit: number;
  allowRawSelection: boolean;
  allowDownloads: boolean;
  watermarkEnabled: boolean;
  expiresAt: string;
  viewsCount: number;
  downloadsCount: number;
  qrSlug: string;
  videoReelTitle?: string;
  comments: GalleryComment[];
  status: 'draft' | 'proofing' | 'approved' | 'delivered';
}

export interface FaceCluster {
  id: string;
  shootId: string;
  personLabel: string;
  roleTag: string;
  avatarSrc: string;
  frameIds: string[];
  confidence: number;
}

export interface PrintProduct {
  id: string;
  name: string;
  category: 'print' | 'album' | 'canvas' | 'digital';
  dimensions: string;
  costInr: number;
  priceInr: number;
  active: boolean;
}

export interface WatermarkPreset {
  id: string;
  name: string;
  text: string;
  opacity: number; // 10..100
  position: 'bottom-right' | 'center' | 'tiled';
  scale: number; // 12..42
}

export interface TransferJob {
  id: string;
  targetName: string;
  protocol: 'FTP' | 'SFTP' | 'Cloud R2';
  host: string;
  filesCount: number;
  totalMb: number;
  progress: number; // 0..100
  status: 'queued' | 'uploading' | 'completed';
}

export interface AlbumSpread {
  id: string;
  title: string;
  layout: 'full-bleed' | 'split-2' | 'editorial-3';
  frameIds: string[];
  caption: string;
}

export interface DigitalAlbum {
  id: string;
  title: string;
  clientName: string;
  galleryId: string;
  coverStyle: 'linen' | 'editorial' | 'glass';
  isPasswordProtected: boolean;
  approvedByClient: boolean;
  spreads: AlbumSpread[];
}

export interface DigitalInvitation {
  id: string;
  eventTitle: string;
  hosts: string;
  eventDate: string;
  venue: string;
  dressCode: string;
  template: 'editorial' | 'heritage' | 'minimal';
  rsvpEnabled: boolean;
  rsvpYesCount: number;
  rsvpPendingCount: number;
  shareSlug: string;
  heroSrc: string;
}

export interface PortfolioConfig {
  studioName: string;
  tagline: string;
  location: string;
  themePreset: 'daylight' | 'obsidian' | 'warm-film';
  featuredGalleryIds: string[];
  contactEmail: string;
  instagramHandle: string;
  acceptingBookings: boolean;
}

export interface BookingSlot {
  setup?:number;category?:string;expires?:string;confirmedAt?:string;
  quoteId?: string;
  eventId?: string;
  venue?: string;
  buffer?: number;
  override?: string;
  id: string;
  title: string;
  sessionType: 'Mini-Session' | 'Pre-Wedding Consult' | 'Portrait Studio' | 'Event Walkthrough';
  dateLabel: string;
  timeLabel: string;
  durationMin: number;
  depositInr: number;
  status: 'available' | 'reserved' | 'confirmed';
  clientName?: string;
}

export type LeadStage = 'inquiry' | 'quoted' | 'booked' | 'delivered';

export interface CrmLead {
  contact?: import("../prototype/jobModel").Contact;
  id: string;
  clientName: string;
  email: string;
  phone: string;
  eventType: string;
  eventDate: string;
  budgetInr: number;
  stage: LeadStage;
  source: string;
  assignedCrewIds: string[];
}

export interface QuoteLineItem {
  id: string;
  description: string;
  qty: number;
  unitPriceInr: number;
}

export interface Quotation {
  schedule?:import("../prototype/jobModel").Milestone[];
  ingest?:import("../prototype/jobModel").Ingest[];
  outputs?:import("../prototype/jobModel").Output[];
  versions?:import("../prototype/jobModel").Revision[];
  request?:string;
  events?: import("../prototype/jobModel").FunctionPlan[];
  journal?: import("../prototype/jobModel").Journal;
  id: string;
  leadId: string;
  quoteNumber: string;
  clientName: string;
  title: string;
  items: QuoteLineItem[];
  discountInr: number;
  taxPercent: number;
  paidInr: number;
  status: 'draft' | 'sent' | 'accepted';
  createdAt: string;
}

export interface Contract {
  id: string;
  title: string;
  clientName: string;
  eventDate: string;
  totalValueInr: number;
  clauses: string[];
  status: 'pending' | 'signed';
  signedAt?: string;
  signatureDataUrl?: string;
}

export type StaffPermission = 'culling' | 'delivery' | 'business' | 'finance';

export interface StaffMember {
  id: string;
  name: string;
  role: 'Lead Photographer' | 'Senior Editor' | 'Second Shooter' | 'Studio Manager';
  email: string;
  permissions: StaffPermission[];
  activeShootsCount: number;
}

export interface WorkflowRule {
  id: string;
  name: string;
  trigger: string;
  channel: 'Email' | 'WhatsApp' | 'Email + WhatsApp' | 'Create task';
  condition?: string;
  templatePreview: string;
  enabled: boolean;
  runsCount: number;
}

export interface ColorPreset {
  id: string;
  name: string;
  category: 'Wedding' | 'Editorial' | 'Film' | 'Monochrome';
  cssFilter: string;
  description: string;
}
