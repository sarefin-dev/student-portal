import nextConfig from "eslint-config-next";

const eslintConfig = [
  ...nextConfig,
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "src/components/ui/**",
      ".velite/**",
    ],
  },
];

export default eslintConfig;
