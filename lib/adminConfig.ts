export const adminEmails = [
  "tejendrasrajawat@gmail.com",
  "tejendrahimself@gmail.com",
];

export const isAdminEmail = (email?: string | null) =>
  Boolean(email && adminEmails.includes(email));
