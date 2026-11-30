import type { GuestLang } from '@/lib/ux-helpers';

export interface LandingCopy {
  eyebrow: string;
  h1a: string;
  h1b: string;
  lede: string;
  join: string;
  portal: string;
  proof: [string, string, string];
  previewLabel: string;
  previewOverline: string;
  previewTitle: string;
  previewSub: string;
  live: string;
  stats: [string, string, string];
  meeting: string;
  everyone: string;
  everyoneSub: string;
  introKicker: string;
  introH: string;
  introP: string;
  featKicker: string;
  featH: string;
  featP: string;
  features: { title: string; text: string }[];
  travellersBadge: string;
  travellersH: string;
  travellersP: string;
  travellers: string[];
  agencyBadge: string;
  agencyH: string;
  agencyP: string;
  agency: string[];
  howKicker: string;
  howH: string;
  howP: string;
  steps: { title: string; text: string }[];
  trustKicker: string;
  trustH: string;
  trustP: string;
  trust: string[];
  ctaKicker: string;
  ctaH: string;
  ctaP: string;
  footerP: string;
  footerFeatures: string;
}

export const LANDING_COPY: Record<GuestLang, LandingCopy> = {
  en: {
    eyebrow: 'LIVE COMPANION FOR GROUP TOURS',
    h1a: 'Everyone together.',
    h1b: 'No WhatsApp chaos.',
    lede: 'Your tour group, leader, coach and hotel on one calm live map. Nothing to download. Works in English and বাংলা.',
    join: 'Join your trip',
    portal: 'Operations portal',
    proof: ['Roster-verified access', 'English & বাংলা', 'No app download'],
    previewLabel: 'LIVE TOUR COMPANION',
    previewOverline: 'ROSTER-LOCKED GROUP',
    previewTitle: 'Malaysia Discovery Tour',
    previewSub: 'Kuala Lumpur · Coach A & B',
    live: 'Live',
    stats: ['Verified pax', 'On live map', 'Next bus'],
    meeting: 'Petronas Lobby · Meeting point',
    everyone: 'Everyone accounted for',
    everyoneSub: 'Leader pin · Taxi card · Offline hotel info',
    introKicker: 'WHY GROUPS SWITCH',
    introH: 'Goodbye “where is the bus?”. Hello calm travel.',
    introP: 'No more buried hotel addresses, endless phone calls or 15-minute paper headcounts. One verified group, from airport check-in to the flight home.',
    featKicker: 'EVERYTHING IN ONE PLACE',
    featH: 'Simple for first-time flyers. Powerful for tour leaders.',
    featP: 'Big buttons, plain words, fast on roaming data. Strong enough to run a 200-passenger multi-coach departure.',
    features: [
      { title: 'Live group map', text: 'See your tour leader, the parked coach, meeting points and fellow travellers on one map.' },
      { title: 'Show-to-Taxi card', text: 'One tap shows your hotel name and address in the local language for any driver.' },
      { title: '30-second roll calls', text: 'Coach headcounts in seconds. Unchecked passengers float to the top with one-tap call.' },
      { title: 'One-tap SOS', text: 'Send help with your exact location, or message the leader directly.' }
    ],
    travellersBadge: 'FOR TRAVELLERS & FAMILIES',
    travellersH: 'Peace of mind in any city',
    travellersP: 'Find your leader, bus and hotel in one tap, even when roaming internet is slow.',
    travellers: [
      'Opens from WhatsApp or QR. No download',
      'Always see your leader and next meeting point',
      'Hotel, flight and baggage info works offline',
      'Built-in BDT currency converter for shopping',
      'Switch to বাংলা any time'
    ],
    agencyBadge: 'FOR TRAVEL COMPANIES & LEADERS',
    agencyH: 'Five-star operations on every tour',
    agencyP: 'Manage rosters, live radar, SOS and roll calls from one command desk.',
    agency: [
      'Replace 100-person WhatsApp groups with one hub',
      'Cut coach boarding from 15 minutes to 30 seconds',
      'Closed roster access. No outsiders',
      'Live view across every active departure',
      'QR welcome posters, CSV export and BI reports'
    ],
    howKicker: 'READY IN 3 MINUTES',
    howH: 'Set up before take-off. Stay in sync all trip.',
    howP: 'Upload your roster once, share one QR or WhatsApp link, and watch everyone join.',
    steps: [
      { title: 'Upload your roster', text: 'Import Excel or CSV, add hotel and flight details, assign leaders.' },
      { title: 'Share one QR or WhatsApp link', text: 'Only people whose name and phone or passport match the roster can enter.' },
      { title: 'Travel in total sync', text: 'Live map, fast roll calls and instant help, all trip long.' }
    ],
    trustKicker: 'ROSTER-LOCKED SAFETY',
    trustH: 'Only your verified group. Always in touch.',
    trustP: 'Every tour is a private space. Travellers verify with the name and mobile or passport number already on the agency roster, so outsiders can never enter, while your whole group stays reassured and connected.',
    trust: ['Strict roster verification', 'Group and leader always visible', 'One-click archive after the tour'],
    ctaKicker: 'YOUR NEXT DEPARTURE',
    ctaH: 'Bring your whole group into one live space.',
    ctaP: 'Join with your invite, or sign in to launch a new departure.',
    footerP: 'Group travel coordination for tour operators and travellers.',
    footerFeatures: 'Features'
  },
  bn: {
    eyebrow: 'গ্রুপ ট্যুরের লাইভ সঙ্গী',
    h1a: 'সবাই একসাথে।',
    h1b: 'হোয়াটসঅ্যাপের ঝামেলা ছাড়া।',
    lede: 'আপনার ট্যুর গ্রুপ, লিডার, বাস ও হোটেল এক লাইভ ম্যাপে। কিছু ডাউনলোড করতে হবে না। ইংরেজি ও বাংলায় চলে।',
    join: 'আপনার ট্রিপে যোগ দিন',
    portal: 'অপারেশন পোর্টাল',
    proof: ['তালিকা যাচাই করা প্রবেশ', 'ইংরেজি ও বাংলা', 'অ্যাপ ডাউনলোড লাগে না'],
    previewLabel: 'লাইভ ট্যুর সঙ্গী',
    previewOverline: 'তালিকাভুক্ত গ্রুপ',
    previewTitle: 'মালয়েশিয়া ডিসকভারি ট্যুর',
    previewSub: 'কুয়ালালামপুর · বাস এ ও বি',
    live: 'লাইভ',
    stats: ['যাচাইকৃত যাত্রী', 'ম্যাপে আছেন', 'পরের বাস'],
    meeting: 'পেট্রোনাস লবি · মিটিং পয়েন্ট',
    everyone: 'সবাই নিরাপদে আছেন',
    everyoneSub: 'লিডারের পিন · ট্যাক্সি কার্ড · অফলাইন হোটেল তথ্য',
    introKicker: 'কেন গ্রুপগুলো বেছে নেয়',
    introH: '“বাস কোথায়?” প্রশ্নকে বিদায়। শান্ত ভ্রমণকে স্বাগত।',
    introP: 'হারিয়ে যাওয়া হোটেলের ঠিকানা, অন্তহীন ফোন কল বা ১৫ মিনিটের কাগজের গণনা আর নয়। এয়ারপোর্ট থেকে ফেরার ফ্লাইট পর্যন্ত একটি যাচাই করা গ্রুপ।',
    featKicker: 'সবকিছু এক জায়গায়',
    featH: 'নতুন যাত্রীর জন্য সহজ। ট্যুর লিডারের জন্য শক্তিশালী।',
    featP: 'বড় বাটন, সহজ ভাষা, রোমিং ডাটায়ও দ্রুত। ২০০ জনের একাধিক বাসের ট্যুরও চালাতে সক্ষম।',
    features: [
      { title: 'লাইভ গ্রুপ ম্যাপ', text: 'ট্যুর লিডার, বাস, মিটিং পয়েন্ট ও সহযাত্রীদের এক ম্যাপে দেখুন।' },
      { title: 'ট্যাক্সি কার্ড', text: 'এক ট্যাপে স্থানীয় ভাষায় হোটেলের নাম ও ঠিকানা ড্রাইভারকে দেখান।' },
      { title: '৩০ সেকেন্ডে হাজিরা', text: 'বাসের গণনা সেকেন্ডে। যারা বাকি, তারা উপরে আসে, এক ট্যাপে কল।' },
      { title: 'এক ট্যাপে জরুরি সাহায্য', text: 'সঠিক লোকেশনসহ সাহায্য চান, বা সরাসরি লিডারকে মেসেজ করুন।' }
    ],
    travellersBadge: 'যাত্রী ও পরিবারের জন্য',
    travellersH: 'যেকোনো শহরে নিশ্চিন্ত থাকুন',
    travellersP: 'রোমিং ইন্টারনেট ধীর হলেও এক ট্যাপে লিডার, বাস ও হোটেল খুঁজে নিন।',
    travellers: [
      'হোয়াটসঅ্যাপ বা QR থেকে খোলে। ডাউনলোড নেই',
      'লিডার ও পরবর্তী মিটিং পয়েন্ট সবসময় দেখুন',
      'হোটেল, ফ্লাইট ও ব্যাগেজ তথ্য অফলাইনে চলে',
      'কেনাকাটার জন্য টাকার কনভার্টার',
      'যেকোনো সময় বাংলায় বদলান'
    ],
    agencyBadge: 'ট্রাভেল কোম্পানি ও লিডারদের জন্য',
    agencyH: 'প্রতিটি ট্যুরে ফাইভ-স্টার অপারেশন',
    agencyP: 'এক কমান্ড ডেস্ক থেকে তালিকা, লাইভ ম্যাপ, জরুরি সাহায্য ও হাজিরা সামলান।',
    agency: [
      '১০০ জনের হোয়াটসঅ্যাপ গ্রুপের বদলে একটি হাব',
      'বাসে ওঠার সময় ১৫ মিনিট থেকে ৩০ সেকেন্ড',
      'বন্ধ তালিকা, বাইরের কেউ ঢুকতে পারে না',
      'সব চলমান ট্যুরের লাইভ চিত্র',
      'QR পোস্টার, CSV ও BI রিপোর্ট'
    ],
    howKicker: '৩ মিনিটে প্রস্তুত',
    howH: 'যাত্রার আগেই সাজান। পুরো ট্রিপে একসাথে থাকুন।',
    howP: 'একবার তালিকা আপলোড করুন, একটি QR বা হোয়াটসঅ্যাপ লিংক শেয়ার করুন, আর সবাইকে যোগ দিতে দেখুন।',
    steps: [
      { title: 'যাত্রী তালিকা আপলোড করুন', text: 'Excel বা CSV ইমপোর্ট করুন, হোটেল ও ফ্লাইট যোগ করুন, লিডার ঠিক করুন।' },
      { title: 'একটি QR বা হোয়াটসঅ্যাপ লিংক শেয়ার করুন', text: 'তালিকার নাম ও ফোন বা পাসপোর্ট মিললে তবেই প্রবেশ।' },
      { title: 'একসাথে ভ্রমণ করুন', text: 'পুরো ট্রিপে লাইভ ম্যাপ, দ্রুত হাজিরা ও তাৎক্ষণিক সাহায্য।' }
    ],
    trustKicker: 'তালিকা-বন্ধ নিরাপত্তা',
    trustH: 'শুধু আপনার যাচাই করা গ্রুপ। সবসময় যোগাযোগে।',
    trustP: 'প্রতিটি ট্যুর একটি ব্যক্তিগত জায়গা। এজেন্সির তালিকায় থাকা নাম এবং মোবাইল বা পাসপোর্ট নম্বর দিয়ে যাত্রীরা যাচাই হন, তাই বাইরের কেউ ঢুকতে পারে না, আর পুরো গ্রুপ থাকে নিশ্চিন্ত ও যুক্ত।',
    trust: ['কঠোর তালিকা যাচাই', 'গ্রুপ ও লিডার সবসময় দৃশ্যমান', 'ট্যুর শেষে এক ক্লিকে আর্কাইভ'],
    ctaKicker: 'আপনার পরবর্তী যাত্রা',
    ctaH: 'পুরো গ্রুপকে এক লাইভ জায়গায় আনুন।',
    ctaP: 'আমন্ত্রণ দিয়ে যোগ দিন, বা নতুন ট্যুর শুরু করতে সাইন ইন করুন।',
    footerP: 'ট্যুর অপারেটর ও যাত্রীদের জন্য গ্রুপ ভ্রমণ সমন্বয়।',
    footerFeatures: 'ফিচার'
  }
};
