import tseslint from "typescript-eslint"

export default tseslint.config(
  { ignores: ["lib/**", "coverage/**", "node_modules/**", "test/**"] },
  {
    files: ["src/**/*.ts"],
    extends: [tseslint.configs.recommended],
    rules: {
      // DOM APIs accept and return arbitrary user objects, so `any` is intentional
      "@typescript-eslint/no-explicit-any": "off",
      // interface methods keep their full signatures for implementations to override
      "@typescript-eslint/no-unused-vars": ["error", { args: "none" }],
      "@typescript-eslint/no-empty-object-type": ["error", { allowInterfaces: "with-single-extends" }],
    },
  },
)
