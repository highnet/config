# Configuration Files Repository

This repository stores various configuration files for different tools and projects.

## Contents

This repository includes configuration for:

- Git (`.gitignore`)
- Prettier (`.prettierrc`, `.prettierignore`)
- ESLint (`eslint.config.mjs`)
- EditorConfig (`.editorconfig`)
- TypeScript (`tsconfig.json`)
- Node version (`.nvmrc`)
- VS Code (`settings.json`)
- Agent coding conventions (`AGENTS.md`)
- Claude Code (`CLAUDE.md`, `settings.json`)
- yabai (`.yabairc`) - automatic BSP tiling window manager for macOS
- skhd (`.skhdrc`) - hotkey daemon that provides yabai's keybindings

## Usage

### Bootstrap a repository

`bin/bootstrap.mjs` applies the project-level files to a repository in one step. It never touches machine configs (VS Code, yabai, skhd).

```bash
npx github:highnet/config <target-dir> [--force] [--install] [--community] [--licence "<holder>"] [--dry-run]
```

- Tool configs (`eslint.config.mjs`, `tsconfig.json`, `.prettierrc`, `.prettierignore`, `.editorconfig`, `.nvmrc`) are created when missing. `--force` replaces existing ones.
- `AGENTS.md`, `CLAUDE.md`, `.claude/settings.json` and `.gitignore` are merged, never overwritten. The coding conventions are appended once, missing CLAUDE.md sections are added, hooks are merged, and missing ignore lines are added.
- `--install` adds the dev dependencies the ESLint config needs (`prettier`, `eslint-plugin-prettier`, `eslint-config-prettier`).
- `--community` adds `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md` and `SECURITY.md`. `--licence "<holder>"` adds the MIT licence. Both are off by default, because private client repositories are not MIT-licensed.
- `--dry-run` prints what would change.

### Individual files

Clone or download the specific configuration files you need for your projects.

For quickly setting up a new project with common boilerplate files like `README.md`, `LICENCE.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, and `SECURITY.MD`, you can use the `create-project-files.bat` script from the [windows_cli repository](https://github.com/highnet/windows_cli/blob/main/scripts/create-project-files.bat). Download and run this script in your new project's root directory.

## License

This project is licensed under the MIT License - see the [LICENCE.md](LICENCE.md) file for details.

## Code of Conduct

Please note that this project is released with a Contributor Code of Conduct. By participating in this project you agree to abide by its terms. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Contributing

Contributions are welcome! If you have a common configuration that could be useful, please feel free to open a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Support

If you find an issue with a configuration file or have a suggestion, please open an issue in the repository.

## Contact

You can contact the maintainer via GitHub.

## Acknowledgements

Thanks to all contributors and the open-source community for providing the tools these configurations support.
