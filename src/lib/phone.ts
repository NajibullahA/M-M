import { parsePhoneNumberFromString } from "libphonenumber-js";

export function phoneHref(phone: string) {
  const parsed = parsePhoneNumberFromString(phone, "DE");
  return `tel:${parsed?.number ?? phone.replace(/[^+\d]/g, "")}`;
}

export function formatPhone(phone: string) {
  const parsed = parsePhoneNumberFromString(phone, "DE");
  return parsed?.formatNational() ?? phone;
}
