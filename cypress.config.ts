import { execFileSync } from "node:child_process";

import { defineConfig } from "cypress";

const runSupportScript = (script: string, email: string) =>
  execFileSync("npx", ["tsx", `./cypress/support/${script}.ts`, email], {
    encoding: "utf8",
  });

export default defineConfig({
  e2e: {
    setupNodeEvents: (on, config) => {
      const isDev = config.watchForFileChanges;
      const port = process.env.PORT ?? (isDev ? "3000" : "8811");
      const configOverrides: Partial<Cypress.PluginConfigOptions> = {
        baseUrl: `http://localhost:${port}`,
        screenshotOnRunFailure: !process.env.CI,
      };

      // To use this:
      // cy.task('log', whateverYouWantInTheTerminal)
      on("task", {
        log: (message) => {
          console.log(message);

          return null;
        },
        createUser: (email: string) => runSupportScript("create-user", email),
        deleteUser: (email: string) => runSupportScript("delete-user", email),
      });

      return { ...config, ...configOverrides };
    },
  },
});
