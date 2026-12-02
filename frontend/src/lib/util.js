// Small shared helpers and the visual vocabulary (photos, status icons and colours).
import { Ban, CircleCheck, CircleX, Clock, CreditCard, Flag, Hourglass, Inbox, Star } from 'lucide-react';

export const HOME = { lat: 30.4384, lng: 77.6245 }; // Paonta Sahib, the default map centre

// Photos for each machine type: shown on category tiles and when an owner has not uploaded a photo.
const PHOTO_FILES = {
    TRACTOR: 'tractor', ROTAVATOR: 'rotavator', CULTIVATOR: 'cultivator', PLOUGH: 'plough',
    SEED_DRILL: 'seed-drill', HARVESTER: 'harvester', THRESHER: 'thresher', SPRAYER: 'sprayer',
    WATER_PUMP: 'water-pump', POWER_TILLER: 'power-tiller', TROLLEY: 'trolley', OTHER: 'other',
};

export const categoryPhoto = (category) => `/img/equipment/${PHOTO_FILES[category] || 'other'}.jpg`;

/** Booking status -> [icon, colour]. Colour and icon together, so the status reads without words. */
export const STATUS = {
    AWAITING_PAYMENT: [CreditCard, 'amber'], REQUESTED: [Clock, 'amber'], CONFIRMED: [CircleCheck, 'green'],
    REJECTED: [CircleX, 'red'], CANCELLED: [Ban, 'grey'], COMPLETED: [Flag, 'blue'], EXPIRED: [Hourglass, 'grey'],
};

export const NOTIFICATION_ICONS = {
    BOOKING_REQUESTED: [Inbox, 'amber'], BOOKING_CONFIRMED: [CircleCheck, 'green'], BOOKING_REJECTED: [CircleX, 'red'],
    BOOKING_CANCELLED: [Ban, 'grey'], BOOKING_COMPLETED: [Star, 'blue'], BOOKING_EXPIRED: [Hourglass, 'grey'],
};

export const MAX_DAYS = 30;

export function isoDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const today = () => isoDate(new Date());

export function addDays(iso, n) {
    const d = new Date(`${iso}T00:00:00`);
    d.setDate(d.getDate() + n);
    return isoDate(d);
}

export function locate() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) return reject(new Error('no geolocation'));
        navigator.geolocation.getCurrentPosition(
            (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
            reject,
            { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 });
    });
}

/** Reads a form into a plain object; empty strings become null. */
export function formData(form) {
    const data = {};
    new FormData(form).forEach((value, key) => {
        if (typeof value === 'string') data[key] = value.trim() === '' ? null : value.trim();
    });
    return data;
}

/* ---- read aloud: many users read little, so key screens can be listened to ---- */
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function speak(text, lang, onEnd) {
    if (!canSpeak()) return;
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = `${lang}-IN`;
    const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
    if (voice) utterance.voice = voice;
    utterance.rate = 0.9; // a little slower is easier to follow
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
    speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
    if (canSpeak()) speechSynthesis.cancel();
}
