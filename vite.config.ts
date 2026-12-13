// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

import { defineConfig } from 'vite';
import {androidUiLanguagePlugin} from './scripts/i18n-transform.mjs';
export default defineConfig({ base: './', plugins:[androidUiLanguagePlugin()], build: { target: 'es2022' } });
