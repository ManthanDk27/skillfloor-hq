/**
 * SkillFloor HQ: Settings > Tools "Run". Opens a visible terminal window that runs
 * one tool's install command from the app's own catalog, so the person sees every
 * line and answers any password or "Allow?" prompt themselves. The renderer sends
 * only the tool id; the command never comes from the page.
 */
import { spawn } from 'node:child_process';
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { toolCatalog } from '../shared/toolCatalog';

export function runToolInstall(id: unknown): { ok: boolean; error?: string } {
  const spec = toolCatalog().find((t) => t.id === id);
  const win = process.platform === 'win32';
  const command = spec ? (win ? spec.install.win32 : spec.install.posix).trim() : '';
  if (!spec || !command) return { ok: false, error: 'This tool has no install command.' };
  const label = spec.label.replace(/[^\w .·-]/g, '');
  const dir = mkdtempSync(join(tmpdir(), 'skillfloor-install-'));
  try {
    if (win) {
      const file = join(dir, 'install.cmd');
      writeFileSync(file, `@echo off\r\ntitle Installing ${label}\r\necho Installing ${label} (you started this from SkillFloor HQ)\r\necho.\r\necho ^> ${command.replace(/[&|<>^]/g, '^$&')}\r\n${command}\r\necho.\r\necho Finished. You can close this window.\r\npause >nul\r\n`, 'utf8');
      spawn('cmd.exe', ['/c', 'start', '""', `"${file}"`], { detached: true, stdio: 'ignore', windowsHide: false, windowsVerbatimArguments: true }).unref();
    } else {
      const file = join(dir, 'install.command');
      writeFileSync(file, `#!/bin/bash\necho "Installing ${label} (you started this from SkillFloor HQ)"\necho\necho '> ${command.replace(/'/g, "'\''")}'\n${command}\necho\necho "Finished. You can close this window."\nread -r -n 1\n`, 'utf8');
      chmodSync(file, 0o755);
      const [bin, args] = process.platform === 'darwin' ? ['open', ['-a', 'Terminal', file]] : ['x-terminal-emulator', ['-e', file]];
      const p = spawn(bin, args as string[], { detached: true, stdio: 'ignore' });
      p.on('error', () => { /* no terminal app: the Copy button is still there */ });
      p.unref();
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
