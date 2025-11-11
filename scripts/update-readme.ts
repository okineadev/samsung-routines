import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	writeFileSync,
} from 'node:fs'
import { basename, dirname, join, relative } from 'node:path'
import QRCode from 'qrcode'

/**
 * Root directory of the project (works even under Bun)
 */
const ROOT = join(dirname(new URL(import.meta.url).pathname), '..')

/**
 * Reads all `.rtn` routine exports from `./routines/`.
 *
 * @returns Array of filenames (without IO metadata)
 */
function getRoutineFiles(): string[] {
	const routinesDir = join(ROOT, 'routines')
	return readdirSync(routinesDir).filter((f) => f.endsWith('.rtn'))
}

/**
 * Generates SVG QR code file for given routine URL.
 *
 * @param url - Routine+ share URL
 * @param outputPath - Target SVG path
 */
async function generateQrCode(url: string, outputPath: string): Promise<void> {
	await QRCode.toFile(outputPath, url, {
		width: 256,
		errorCorrectionLevel: 'low',
		type: 'svg',
	})
}

/**
 * Updates README.md section between:
 * <!-- ROUTINES_LIST_START -->
 * ...
 * <!-- ROUTINES_LIST_END -->
 *
 * Section is fully regenerated every run.
 *
 * @param entries - Markdown lines for each routine entry
 */
function updateReadme(entries: string[]): void {
	const readmePath = join(ROOT, 'README.md')
	const readme = readFileSync(readmePath, 'utf-8')

	const updated = readme.replace(
		/(<!-- ROUTINES_LIST_START -->)([\s\S]*?)(<!-- ROUTINES_LIST_END -->)/,
		`$1\n${entries.join('\n')}\n$3`,
	)

	writeFileSync(readmePath, updated)
}

const GITHUB_RAW_BASE =
	'https://raw.githubusercontent.com/okineadev/samsung-routines/main/routines/'

const qrDir = join(ROOT, 'qr')
if (!existsSync(qrDir)) mkdirSync(qrDir)

const entries: string[] = []

for (const file of getRoutineFiles()) {
	const name = basename(file, '.rtn')
	const rawUrl = `${GITHUB_RAW_BASE}${encodeURIComponent(file)}`
	const qrSvg = join(qrDir, `${name}.svg`)
	await generateQrCode(rawUrl, qrSvg)
	const relPath = encodeURIComponent(relative(ROOT, qrSvg))
	entries.push(
		`### ${name}\n\n[![QR with the link to the "${basename(file)}" routine file](${relPath})](${rawUrl})\n`,
	)
}

updateReadme(entries)
