// Help center content. Each article is Markdown. Keep these accurate to the
// shipped OS (github.com/rentora-usa/solace-os). They're the source of truth for users.

export const categories = [
  { id: "getting-started", icon: "◆", title: "Getting started", blurb: "Download, verify, install, and your first ten minutes." },
  { id: "updates", icon: "↻", title: "Updates & snapshots", blurb: "How atomic updates work, and how to roll back." },
  { id: "apps", icon: "▦", title: "Apps & packages", blurb: "Sandboxed apps, system packages, and your app list." },
  { id: "desktop", icon: "◐", title: "Desktop & theming", blurb: "Phase, accents, the launcher, and window tiling." },
  { id: "troubleshooting", icon: "⚑", title: "Troubleshooting", blurb: "Fixes for common problems and how to report bugs." },
  { id: "community", icon: "✦", title: "Account & community", blurb: "Your account, the blog, and getting support." },
];

export const articles = [
  // ─────────────────────────────────────────────────────── getting started
  {
    slug: "download-and-verify",
    category: "getting-started",
    title: "Download and verify the ISO",
    summary: "Get the installer image and confirm it arrived intact before writing it anywhere.",
    body: `
Solace 14.2 "Aurora" ships as a single installer image for 64-bit PCs (x86_64).

1. Download **solace-14.2-desktop-x86_64.iso** (about 3.1 GB) from the [download section](index.html#download).
2. Download the matching **.sha256** file from the same place.
3. Check that the two match.

**On Windows** (PowerShell):

\`\`\`
Get-FileHash .\\solace-14.2-desktop-x86_64.iso -Algorithm SHA256
\`\`\`

**On Linux or macOS:**

\`\`\`
sha256sum -c solace-14.2-desktop-x86_64.iso.sha256
\`\`\`

**On Solace itself:** \`solace verify solace-14.2-desktop-x86_64.iso\`

The hash must match the published value exactly. If it doesn't, delete the file and download it again. A mismatch usually means the download was interrupted.
`,
  },
  {
    slug: "install-in-a-vm",
    category: "getting-started",
    title: "Try Solace in a virtual machine",
    summary: "The safest way to try Solace: a VM can't touch your real disks.",
    body: `
A virtual machine is the recommended way to try Solace first.

### VirtualBox

1. **New** → Name \`Solace\`, Type **Linux**, Version **Fedora (64-bit)**.
2. Give it **4096 MB** of memory and **2 or more CPUs**, and tick **Enable EFI**. Solace boots with UEFI only.
3. Create a **30 GB** virtual disk.
4. **Settings → Display:** Graphics Controller **VMSVGA**, maximum video memory, and **Enable 3D Acceleration**.
5. **Settings → Storage:** attach the Solace ISO to the optical drive.
6. Start the VM and follow the installer.

### GNOME Boxes / virt-manager (Linux hosts)

Create a new VM from the ISO, choose UEFI firmware, and give it 4 GB of RAM and 30 GB of disk. Turn on **3D acceleration** (virtio-gpu with OpenGL) for smooth animations.

### Hyper-V

Use a **Generation 2** VM with **Secure Boot turned off**.

> Solace's compositor draws everything with the GPU. Without 3D acceleration in the VM it still works, but animations and blur will be slower than on real hardware.
`,
  },
  {
    slug: "install-on-hardware",
    category: "getting-started",
    title: "Install on a real PC",
    summary: "Write the ISO to a USB stick, boot it, and install alongside or instead of another OS.",
    body: `
> **Back up first.** Installing an operating system can erase data if you pick the wrong disk.

### 1. Make a bootable USB stick (8 GB or larger)

- **Windows:** [Fedora Media Writer](https://fedoraproject.org/workstation/download) (choose "Select .iso file"), or Rufus in **DD image** mode.
- **macOS / Linux:** Fedora Media Writer or balenaEtcher.

### 2. Boot from the USB stick

Restart and open your firmware's boot menu (usually <kbd>F12</kbd>, <kbd>F11</kbd>, <kbd>F8</kbd> or <kbd>Esc</kbd>). Pick the USB stick's **UEFI** entry.

### 3. Run the installer

- **Installation Destination:** choose the disk.
  - To replace everything on it, let the installer partition it automatically.
  - To keep Windows, choose **Reclaim space**, shrink the Windows partition, and leave the new free space for Solace.
- **User creation:** make your account and tick *Make this user administrator*.
- Click **Begin Installation**, then reboot when it's done.

### Hardware notes

- **Graphics:** Intel and AMD work out of the box. NVIDIA works with the open-source driver; the proprietary driver isn't included yet.
- **Secure Boot:** Solace uses Fedora's signed kernel and bootloader. If your machine refuses to boot the USB, turn Secure Boot off in the firmware settings.
- The installer is not a live session yet, so you can't try Solace from the USB stick without installing.
`,
  },
  {
    slug: "first-boot-tour",
    category: "getting-started",
    title: "Your first ten minutes",
    summary: "A quick tour of the bar, dock, launcher, control center and settings.",
    body: `
After you log in, you'll see:

- **The top bar.** The Solace mark (opens the launcher), your workspaces, the focused window's title, the clock, the **phase indicator** (sun or moon), the tray, and a status cluster for network, volume, battery and notifications.
- **The dock.** Pinned apps, plus anything else that's running. A dot means the app is open; a dash means it's focused. Click a running app again to cycle through its windows.

### Things to try

| Do this | What happens |
|---|---|
| <kbd>Super</kbd> + <kbd>Space</kbd> | Open the launcher. Type to search apps, commands and files |
| <kbd>Super</kbd> + <kbd>Enter</kbd> | Open a terminal |
| Click the clock | Control center: Wi-Fi, volume, Do Not Disturb, notifications |
| <kbd>Super</kbd> + <kbd>,</kbd> | Settings: phase, accent colour, motion, updates |
| <kbd>Super</kbd> + <kbd>Tab</kbd> | Overview of all workspaces |

### Set up the basics

1. **Wi-Fi:** use the network icon in the tray, or click the clock → Wi-Fi.
2. **Pick an accent:** Settings → Appearance → Accent palette.
3. **Check for updates:** run \`solace update\` in a terminal, or use Settings → Updates & snapshots.
`,
  },
  {
    slug: "keyboard-shortcuts",
    category: "getting-started",
    title: "Keyboard shortcuts",
    summary: "Every default shortcut in one place.",
    body: `
<kbd>Super</kbd> is the Windows / ⌘ key. Press <kbd>Super</kbd> + <kbd>Shift</kbd> + <kbd>/</kbd> at any time to see the full list on screen.

### Solace

| Shortcut | Action |
|---|---|
| <kbd>Super</kbd> + <kbd>Space</kbd> | Launcher |
| <kbd>Super</kbd> + <kbd>Enter</kbd> | Terminal |
| <kbd>Super</kbd> + <kbd>E</kbd> | Files |
| <kbd>Super</kbd> + <kbd>N</kbd> | Control center & notifications |
| <kbd>Super</kbd> + <kbd>,</kbd> | Settings |
| <kbd>Super</kbd> + <kbd>P</kbd> | Toggle day/night phase |
| <kbd>Super</kbd> + <kbd>Shift</kbd> + <kbd>R</kbd> | Roll back the last update |
| <kbd>Super</kbd> + <kbd>L</kbd> | Lock |

### Windows & tiling

| Shortcut | Action |
|---|---|
| <kbd>Super</kbd> + <kbd>←</kbd> / <kbd>→</kbd> | Focus the column to the left / right |
| <kbd>Super</kbd> + <kbd>Shift</kbd> + <kbd>←</kbd> / <kbd>→</kbd> | Move the column left / right |
| <kbd>Super</kbd> + <kbd>R</kbd> | Cycle column width (⅓, ½, ⅔, full) |
| <kbd>Super</kbd> + <kbd>F</kbd> | Maximise column |
| <kbd>Super</kbd> + <kbd>Shift</kbd> + <kbd>F</kbd> | Fullscreen |
| <kbd>Super</kbd> + <kbd>[</kbd> / <kbd>]</kbd> | Stack a window into / out of the column |
| <kbd>Super</kbd> + <kbd>W</kbd> | Tabbed column |
| <kbd>Super</kbd> + <kbd>V</kbd> | Float / tile window |
| <kbd>Super</kbd> + <kbd>Q</kbd> | Close window |
| <kbd>Super</kbd> + <kbd>Tab</kbd> | Overview |

### Workspaces

| Shortcut | Action |
|---|---|
| <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>1</kbd>–<kbd>9</kbd> or <kbd>Super</kbd> + <kbd>1</kbd>–<kbd>9</kbd> | Switch workspace |
| <kbd>Super</kbd> + <kbd>Shift</kbd> + <kbd>1</kbd>–<kbd>9</kbd> | Send the column to a workspace |
| <kbd>Super</kbd> + <kbd>↑</kbd> / <kbd>↓</kbd> | Previous / next workspace |

Screenshots: <kbd>Print</kbd> (region), <kbd>Ctrl</kbd> + <kbd>Print</kbd> (screen), <kbd>Alt</kbd> + <kbd>Print</kbd> (window). They're saved to *~/Pictures/Screenshots*.
`,
  },

  // ─────────────────────────────────────────────────────── updates
  {
    slug: "how-updates-work",
    category: "updates",
    title: "How updates work",
    summary: "Solace updates the whole OS as one snapshot, so an update either lands completely or not at all.",
    body: `
Most Linux distributions update by changing thousands of files on a running system, one package at a time. If that gets interrupted, or one package misbehaves, you can end up in a half-updated state.

Solace works differently. Every release of the OS is a single, complete, read-only image, called a **snapshot**. Updating means:

1. **Download** the next snapshot in the background.
2. **Stage** it next to the one you're running.
3. **Reboot** into it whenever you choose.

Your running system is never modified in place, and the previous snapshot stays on disk as a fallback.

### Updating

\`\`\`
solace update
\`\`\`

\`\`\`
◆ checking for a new snapshot…
✓ staged as snapshot 216
reboot to apply, or keep working on the current snapshot
\`\`\`

This also updates your sandboxed (Flatpak) apps. You can do the same thing from **Settings → Updates & snapshots → Check for updates**.

### Automatic staging

By default, Solace downloads and stages new snapshots around **03:30** each night. **It never reboots on its own.** Turn this off under Settings → Updates & snapshots, or with \`solace autostage off\`.

### What's kept between snapshots

Your home folder, settings in \`/etc\`, and everything under \`/var\` (including installed Flatpak apps) carry over untouched. Only the OS itself is swapped.
`,
  },
  {
    slug: "rolling-back",
    category: "updates",
    title: "Roll back an update",
    summary: "Three ways back to the previous snapshot, including one that works even if the desktop won't start.",
    body: `
If something feels wrong after an update, go back to the snapshot you were on before.

### From the desktop

Press <kbd>Super</kbd> + <kbd>Shift</kbd> + <kbd>R</kbd>, or open **Settings → Updates & snapshots → Roll back…**. Confirm with your password, then restart.

### From a terminal

\`\`\`
solace rollback
\`\`\`

Then reboot.

### From the boot menu (if the desktop won't start)

Every snapshot on disk is listed in the boot menu. Restart, and choose the **second** entry when the menu appears. On some machines you need to hold <kbd>Shift</kbd> or tap <kbd>Esc</kbd> during boot to show the menu. That boots the previous snapshot directly, with no commands needed.

### After rolling back

Your files and settings aren't affected. The next \`solace update\` moves you forward again. If an update broke something for you, [tell us](support.html) so we can fix it in the next snapshot.
`,
  },
  {
    slug: "check-status",
    category: "updates",
    title: "Check which snapshot you're on",
    summary: "Use solace status to see your current, staged and fallback snapshots.",
    body: `
\`\`\`
solace status
\`\`\`

\`\`\`
snapshot 215 · up 3 hours, 12 minutes · 412MB / 16GB
  image    ghcr.io/rentora-usa/solace-os:latest
  staged   snapshot 216 (reboot to apply)
  fallback snapshot 214 (solace rollback)
\`\`\`

- **snapshot** is the one you're running now.
- **staged** is downloaded and will be used at the next reboot.
- **fallback** is the previous snapshot, kept so you can roll back.

You can see the same information as a timeline under **Settings → Updates & snapshots**, or at a glance by clicking the clock and looking at the badge in the control center.

For the raw details, \`solace status --json\` prints the full deployment list.
`,
  },

  // ─────────────────────────────────────────────────────── apps
  {
    slug: "installing-apps",
    category: "apps",
    title: "Install apps",
    summary: "solace install puts apps in their own sandbox by default.",
    body: `
Apps on Solace come from [Flathub](https://flathub.org) and run **sandboxed**: each app sees only its own files and the folders and devices you allow.

\`\`\`
solace search spotify
solace install spotify
\`\`\`

\`solace install\` takes a name or a full app ID (like \`com.spotify.Client\`). If several apps match, it installs the top result, so use the full ID when you want to be precise.

Installed apps appear in the launcher (<kbd>Super</kbd> + <kbd>Space</kbd>) straight away. No reboot needed.

### Removing apps

\`\`\`
solace remove com.spotify.Client
\`\`\`

### Permissions

Sandboxed apps ask through the system when they need something like a file outside their sandbox, the camera, or screen sharing. To review or change what an app is allowed to do, install Flatseal:

\`\`\`
solace install com.github.tchx84.Flatseal
\`\`\`

### Preinstalled

Firefox, Files (Nautilus), Text Editor, Image Viewer (Loupe), Archive Manager and the kitty terminal come with every snapshot.
`,
  },
  {
    slug: "system-packages",
    category: "apps",
    title: "Install system packages (layering)",
    summary: "When something must be part of the OS itself, such as drivers, shells or CLI tools, layer it.",
    body: `
Some software can't run in a sandbox: kernel modules, login shells, system services, and some command-line tools. For those, Solace can **layer** a Fedora package on top of the base snapshot:

\`\`\`
solace install --layer htop zsh
\`\`\`

Layered packages are applied at the next reboot, and they're re-applied automatically to every future snapshot.

To remove one:

\`\`\`
solace remove zsh
\`\`\`

### When to layer and when to sandbox

- **Sandbox (default):** desktop apps such as browsers, chat, media, office and games.
- **Layer:** drivers, shells, CLI tools you want everywhere, and system daemons.

Layering many packages makes updates slower and is more likely to conflict with a future snapshot, so keep the list short.

> Turn off **Settings → Behaviour → Sandbox new apps by default** if you'd rather \`solace install\` always layer. Most people should leave it on.
`,
  },
  {
    slug: "app-list",
    category: "apps",
    title: "Keep your apps in one list",
    summary: "Reinstall every app on a new machine with one command.",
    body: `
Every app you install with \`solace install\` is recorded in:

\`\`\`
~/.config/solace/apps.list
\`\`\`

It's a plain text file with one app ID per line, and \`#\` for comments. You can edit it by hand.

To install everything in the list (on a fresh install, or after copying your home folder to a new PC):

\`\`\`
solace sync
\`\`\`

Apps that are already installed are skipped, so it's safe to run any time. Keep the file in your dotfiles repository and every machine stays in step.
`,
  },

  // ─────────────────────────────────────────────────────── desktop
  {
    slug: "day-night-phase",
    category: "desktop",
    title: "Day/night phase",
    summary: "Solace's colours shift gradually with the time of day. Here's how to control it.",
    body: `
With **phase-aware theming** on, the whole desktop slowly warms toward the day palette after sunrise and dims toward the night palette after sunset. It doesn't flip in one go: it blends over about an hour on either side.

The phase also switches your apps. GTK apps, Firefox, Files and the kitty terminal follow it between light and dark.

### Set your sunrise and sunset

**Settings → Appearance → Sunrise & sunset.** The defaults are 06:45 and 19:15.

### Lock it to day or night

- Press <kbd>Super</kbd> + <kbd>P</kbd> to flip between day and night. This pauses the automatic shift.
- Or turn off **Phase-aware theming** in Settings and pick a fixed phase.

To follow the sun again, turn the setting back on, click **Phase** in the control center, or run:

\`\`\`
solace phase auto
\`\`\`

From the command line you can also use \`solace phase day\`, \`solace phase night\` and \`solace phase toggle\`.
`,
  },
  {
    slug: "accent-colours",
    category: "desktop",
    title: "Accent colours",
    summary: "Six palettes that recolour the shell, editor tokens, terminal prompts and GTK apps.",
    body: `
Open **Settings → Appearance → Accent palette** and choose from **Amber** (the default), **Teal**, **Iris**, **Rose**, **Moss** or **Slate**.

The preview above the options shows the change instantly: window chrome, editor syntax colours and a terminal prompt. Each palette has a day and a night variant, so it stays readable in both phases.

The accent also applies to:

- the bar, dock, launcher, notifications, lock screen and focus highlights
- GTK 4 / libadwaita apps such as Files and Text Editor, via the system accent colour

The window focus ring is set in the compositor config, so it stays amber unless you customise it. See [Customise the compositor](help.html?a=customise-niri).
`,
  },
  {
    slug: "launcher-tricks",
    category: "desktop",
    title: "Launcher tricks",
    summary: "The launcher does more than open apps.",
    body: `
Open the launcher with <kbd>Super</kbd> + <kbd>Space</kbd> (or click the Solace mark in the bar).

| Type | Result |
|---|---|
| \`fire\` | Apps, ranked by how well they match. Loose matches like \`ffx\` work too |
| \`update\`, \`lock\`, \`restart\` | Built-in commands such as Update system, Roll back, Lock and Shut down |
| any word with 2+ letters | Matching files and folders in your home folder |
| \`= 12*7+3\` | Calculator. Press <kbd>Enter</kbd> to copy the result |
| \`> htop\` | Run a command in a new terminal |

Use <kbd>↑</kbd> / <kbd>↓</kbd> or <kbd>Tab</kbd> to move, <kbd>Enter</kbd> to open, and <kbd>Esc</kbd> to close. With an empty search, arrow keys move around the app grid.
`,
  },
  {
    slug: "customise-niri",
    category: "desktop",
    title: "Customise the compositor",
    summary: "Change keybinds, gaps, animations and window rules by taking over the niri config.",
    body: `
Solace's window manager is [niri](https://github.com/YaLTeR/niri), a scrollable-tiling Wayland compositor. Its defaults live at:

\`\`\`
/usr/share/solace/niri/config.kdl
\`\`\`

To customise it, copy that file into your home folder:

\`\`\`
mkdir -p ~/.config/niri
cp /usr/share/solace/niri/config.kdl ~/.config/niri/config.kdl
\`\`\`

Edit your copy, and **changes apply live as soon as you save.** If there's an error, niri keeps the last working config and shows a notice.

Check your config before logging out:

\`\`\`
niri validate
\`\`\`

> Once you have your own copy, Solace stops updating your compositor settings with new snapshots. To pick up new defaults later, compare your file with the one in \`/usr/share/solace/niri/\`. To go back to the defaults completely, delete \`~/.config/niri/config.kdl\` and log out and back in.

The niri wiki documents every option: <https://github.com/YaLTeR/niri/wiki/Configuration:-Introduction>
`,
  },

  // ─────────────────────────────────────────────────────── troubleshooting
  {
    slug: "desktop-not-loading",
    category: "troubleshooting",
    title: "The bar or dock is missing",
    summary: "What to do if you log in and see an empty screen or no Solace shell.",
    body: `
The bar, dock, launcher and notifications all come from the Solace shell. If they're missing, the shell probably didn't start or it crashed.

### 1. Open a terminal

Press <kbd>Super</kbd> + <kbd>Enter</kbd>. Window shortcuts still work without the shell.

### 2. Start the shell by hand

\`\`\`
qs -p /usr/share/solace/shell
\`\`\`

If it starts, everything comes back. If it prints errors, copy them into a [support ticket](support.html). They tell us exactly what broke.

### 3. If even the terminal won't open

Switch to a text console with <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>F3</kbd>, log in, and collect the logs:

\`\`\`
journalctl --user -b > ~/session-log.txt
\`\`\`

Return to the graphical session with <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>F1</kbd> or <kbd>F2</kbd>.

### 4. Still broken after an update?

[Roll back](help.html?a=rolling-back). The previous snapshot is in the boot menu.
`,
  },
  {
    slug: "wifi-problems",
    category: "troubleshooting",
    title: "Wi-Fi won't connect",
    summary: "Connect from the terminal, and check whether your adapter is detected.",
    body: `
### Connect from the terminal

\`\`\`
nmcli device wifi list
nmcli device wifi connect "Network Name" --ask
\`\`\`

### Is Wi-Fi turned on?

\`\`\`
nmcli radio wifi on
\`\`\`

You can also toggle it from the control center (click the clock → Wi-Fi).

### Is the adapter detected?

\`\`\`
nmcli device status
\`\`\`

If you don't see a \`wifi\` device, your adapter may need firmware that isn't included. Some Broadcom chips are a common example. Open a [support ticket](support.html) with the output of:

\`\`\`
lspci -nnk | grep -iA3 net
\`\`\`
`,
  },
  {
    slug: "no-sound",
    category: "troubleshooting",
    title: "No sound",
    summary: "Check the output device and volume, then look at what PipeWire sees.",
    body: `
1. Click the clock and check the **volume slider**. Click the speaker icon to unmute.
2. Check which output is the default:

\`\`\`
wpctl status
\`\`\`

The default sink is marked with \`*\`. To switch to another output, use its ID number from that list:

\`\`\`
wpctl set-default 52
\`\`\`

3. For a full mixer with per-app volumes and device selection, install:

\`\`\`
solace install com.saivert.pwvucontrol
\`\`\`

If \`wpctl status\` shows no sinks at all, open a [support ticket](support.html) and include its full output.
`,
  },
  {
    slug: "reporting-bugs",
    category: "troubleshooting",
    title: "Report a bug with useful details",
    summary: "The information that gets bugs fixed fastest.",
    body: `
A good report gets fixed far faster. Please include:

1. **What you did, what you expected, and what happened instead.**
2. **Your snapshot:**

\`\`\`
solace status
\`\`\`

3. **Errors from this boot:**

\`\`\`
journalctl -b -p err --no-pager | tail -50
\`\`\`

4. **For desktop or shell problems**, your session log:

\`\`\`
journalctl --user -b --no-pager | tail -100
\`\`\`

5. **Your hardware**, if relevant:

\`\`\`
lspci -nn | grep -iE "vga|3d|net|audio"
\`\`\`

Then either open a [support ticket](support.html) (it has a box for system info) or file an issue on [GitHub](https://github.com/rentora-usa/solace-os/issues).
`,
  },

  // ─────────────────────────────────────────────────────── community
  {
    slug: "your-account",
    category: "community",
    title: "Your Solace account",
    summary: "What an account is for, and how sign-in works.",
    body: `
A Solace website account lets you:

- write posts for the [community blog](blog.html) and comment on others'
- open support tickets and see the team's replies in one place

**Sign-in is passwordless.** Enter your email on the [account page](account.html) and we'll send a one-time link. Click it and you're in.

From the account page you can set your **display name** and **username** and see all your posts and their review status.

Your account is only for this website. It isn't connected to the operating system or your computer.
`,
  },
  {
    slug: "blog-guidelines",
    category: "community",
    title: "Writing for the community blog",
    summary: "What to write about, how review works, and the few ground rules.",
    body: `
The blog is for anyone who uses Solace. Good topics:

- **Setups and workflows.** Show off your desktop, explain your tiling layout, or share your dotfiles.
- **How-tos.** Something you figured out that others will search for.
- **Hardware reports.** What works on your laptop, and what needed tweaking.
- **Projects.** Something you're building on or for Solace.

### How it works

1. Write in Markdown on the [editor page](write.html). The live preview shows exactly how the post will look.
2. **Submit for review.** A moderator reads it, usually within a few days.
3. Once it's approved, it's public. If a moderator has notes, they'll show on your post so you can edit and resubmit.

Editing a published post sends it back for a quick review.

### Ground rules

- Be kind and constructive. Disagree with ideas, not people.
- No spam, affiliate links, or anything you wouldn't show a colleague.
- Credit sources and other people's work.
- Commands should be safe to copy. Warn readers clearly before anything destructive.
`,
  },
  {
    slug: "getting-support",
    category: "community",
    title: "How to get help",
    summary: "Where to go depending on what you need.",
    body: `
- **How do I…?** Search this help center first. Most questions are answered here.
- **Something's broken.** Open a [support ticket](support.html). Signed-in users can follow replies on that page, and if you're not signed in, we'll answer by email.
- **A reproducible bug in the OS.** File it on [GitHub](https://github.com/rentora-usa/solace-os/issues), so it's tracked alongside the code.
- **Show and tell, tips, discussion.** Post on the [community blog](blog.html).

Before you write in, check [Known issues](support.html#known-issues). Your problem might already have a workaround.
`,
  },
];
