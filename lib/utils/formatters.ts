export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value);
}

export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("en-IN").format(new Date(value));
}

export function getSeason(): string {
  const month = new Date().getMonth() + 1;
  if (month >= 6 && month <= 10) return 'Kharif';
  if (month >= 11 || month <= 2) return 'Rabi';
  return 'Zaid';
}
