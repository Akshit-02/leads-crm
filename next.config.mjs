/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: { root: import.meta.dirname },
  redirects: async () => [
    { source: "/", destination: "/companies", permanent: false },
    // Links and cached redirects from the previous version of the app.
    { source: "/login", destination: "/companies", permanent: false },
    { source: "/company", destination: "/companies", permanent: false },
    { source: "/company/create", destination: "/companies", permanent: false },
    {
      source: "/company/edit/:id",
      destination: "/companies?view=:id",
      permanent: false,
    },
    {
      source: "/company/:id/contacts/edit/:contact",
      destination: "/contacts?view=:contact",
      permanent: false,
    },
    {
      source: "/company/:id/contacts/create",
      destination: "/companies?view=:id",
      permanent: false,
    },
    {
      source: "/company/:id/contacts/:contact/:rest*",
      destination: "/contacts?view=:contact",
      permanent: false,
    },
    {
      source: "/company/:id/:rest*",
      destination: "/companies?view=:id",
      permanent: false,
    },
  ],
};

export default nextConfig;
