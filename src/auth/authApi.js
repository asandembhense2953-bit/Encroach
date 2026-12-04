// STAND-IN FOR THE BACKEND.
// Everything here runs in the browser and saves to localStorage so the pages can be built and tested
// before the backend exists. When the backend is ready, replace the body of each function with a
// fetch() call to the real endpoint (see the notes above each one). The pages do not need to change.
//
// Passwords are never stored here. In demo mode any password is accepted for a confirmed account,
// except the built-in demo account, which needs its own password.

import { DEMO_ACCOUNT } from "./demoAccount.js"; // demo account

export const DEMO = true;

const USERS_KEY = "encroach_demo_users";
const SESSION_KEY = "encroach_demo_session";

const { password: DEMO_PASSWORD, ...DEMO_DETAILS } = DEMO_ACCOUNT; // demo account
const demoUser = { ...DEMO_DETAILS, confirmed: true, token: null }; // demo account

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage can be blocked; the demo then forgets everything on refresh */
  }
}

// demo account: makes sure the built-in account is always in the list.
function users() {
  const list = read(USERS_KEY, []);
  if (list.some((u) => u.id === demoUser.id)) return list;
  const seeded = [demoUser, ...list];
  write(USERS_KEY, seeded);
  return seeded;
}
const publicUser = (u) => ({ id: u.id, name: u.name, surname: u.surname, email: u.email, cellphone: u.cellphone, address: u.address });
const newToken = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

// Later: POST /api/auth/signup. The backend saves the user as "unconfirmed" and emails the link.
export async function signUp({ name, surname, email, cellphone, address }) {
  const list = users();
  const key = email.trim().toLowerCase();
  if (list.some((u) => u.email === key)) throw new Error("exists");
  const user = { id: Date.now(), name: name.trim(), surname: surname.trim(), email: key, cellphone: cellphone.trim(), address: address.trim(), confirmed: false, token: newToken() };
  write(USERS_KEY, [...list, user]);
  return { email: user.email, token: user.token }; // the token is only returned because no email is sent in demo mode
}

// Later: GET or POST /api/auth/confirm with the token from the email link.
export async function confirmEmail(token) {
  const list = users();
  const user = list.find((u) => u.token && u.token === token);
  if (!user) throw new Error("invalid");
  user.confirmed = true;
  user.token = null;
  write(USERS_KEY, list);
  return user.email;
}

// Later: POST /api/auth/signin. The backend checks the password and starts the session.
export async function signIn(email, password) {
  const user = users().find((u) => u.email === email.trim().toLowerCase());
  if (!user) throw new Error("wrong");
  if (user.id === demoUser.id && password !== DEMO_PASSWORD) throw new Error("wrong"); // demo account
  if (!user.confirmed) throw new Error("unconfirmed");
  write(SESSION_KEY, { id: user.id });
  return publicUser(user);
}

// Later: POST /api/auth/signout.
export async function signOut() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* nothing to clear */
  }
}

// Later: GET /api/me. Used on every page load to find out who is signed in.
export function getSession() {
  const session = read(SESSION_KEY, null);
  if (!session) return null;
  const user = users().find((u) => u.id === session.id);
  return user ? publicUser(user) : null;
}

// Later: PUT /api/me with name, surname, cellphone and address.
export async function updateProfile(id, { name, surname, cellphone, address }) {
  const list = users();
  const user = list.find((u) => u.id === id);
  if (!user) throw new Error("missing");
  Object.assign(user, { name: name.trim(), surname: surname.trim(), cellphone: cellphone.trim(), address: address.trim() });
  write(USERS_KEY, list);
  return publicUser(user);
}

// Later: POST /api/auth/resend-confirmation.
export async function resendConfirmation(email) {
  const list = users();
  const user = list.find((u) => u.email === email.trim().toLowerCase() && !u.confirmed);
  if (user) {
    user.token = newToken();
    write(USERS_KEY, list);
    return { token: user.token };
  }
  return { token: null };
}

// Later: POST /api/auth/forgot-password. Always answers the same, so nobody can test which emails exist.
export async function requestPasswordReset() {
  return true;
}