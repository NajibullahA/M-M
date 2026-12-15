export function phoneHref(phone: string) {
  return `tel:${phone.replace(/[^+\d]/g, "")}`;
}

export function formatPhone(phone: string) {
  if (phone.replace(/\s/g, "") === "+4923162872087") {
    return "0231 628 720 87";
  }
  return phone;
}
