/** Three engraved metal layers share a 32-unit plate. The Wardrobe supplies the
 * metal and the existing drag target supplies the two interaction states. */
function plate(paths: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><g stroke="black" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round" fill="none">${paths}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

function fitting(id: string, name: string, description: string, bed: string, left: string, right: string) {
  return { id, name, description, author:'Hollow Wake', motif:id, tokens:{
    '--inv-disposal-bed':plate(bed), '--inv-disposal-left':plate(left), '--inv-disposal-right':plate(right),
  } };
}

export const DISPOSAL_FITTINGS = [
  fitting('seal', 'Severance Seal', 'A split crystal set in an interrupted seal. The halves part as the item approaches.',
    '<path d="M12 3 7 5 3 11v3m0 4v3l5 6 4 2m8 0 5-3 4-6v-2m0-4v-3l-4-6-5-2M16 1v3m0 24v3M1 16h4m22 0h4"/><path d="M7 12a10 10 0 0 1 5-5m8 18a10 10 0 0 0 5-6" opacity=".65"/>',
    '<path d="m16 6-7.5 9.5 5 7.5-.8-7.3 3.2-3.3-2-.9z" fill="black" stroke-width=".65"/>',
    '<path d="m18 9 5.5 7.5-7.5 9 1.1-6.5-1.5-2 3.5-3.4z" fill="black" stroke-width=".65"/>'),
  fitting('gate', 'Cinder Gate', 'A furnace door cut into the rail. Its grate lifts above a bank of cinders.',
    '<path d="M1.5 26h29M4 23V13a12 12 0 0 1 24 0v10M7 23V13a9 9 0 0 1 18 0v10M3 29h5m16 0h5M15 2v3m-9 1 2 2m18-2-2 2"/><path d="M9 24h14" stroke-width="2.2"/>',
    '<path d="M10 12q6-8 12 0v2H10z" fill="black"/><path d="M11 15v4m5-5v6m5-5v4" stroke-width="2"/>',
    '<path d="m12 22 1-2 1 2m3 0 2-3 1 3" />'),
  fitting('shears', 'Threadcutter', 'Twin blades stitched into the binding. Their points close across the thread.',
    '<path d="M1 8h3m3 0h3m12 0h3m3 0h3" stroke-dasharray="2 2"/><circle cx="16" cy="18" r="1.5" fill="black" stroke="none"/>',
    '<path d="m7 2 10.8 15.8 4 3.7-1.9 1.4L15 18z" fill="black" stroke-width=".7"/><ellipse cx="23" cy="24.5" rx="3.1" ry="4.1" transform="rotate(-36 23 24.5)"/>',
    '<path d="m25 2-10.8 15.8-4 3.7 1.9 1.4L17 18z" fill="black" stroke-width=".7"/><ellipse cx="9" cy="24.5" rx="3.1" ry="4.1" transform="rotate(36 9 24.5)"/>'),
];

/** The Wardrobe sample uses the same fitting without enrolling in the drop system. */
export function disposalFittingHtml(preview = false): string {
  return `<div class="bag-destroy"${preview ? '' : ' data-drop="destroyItem" title="Permanently delete an item or stack, including fitted Vestiges. Socketed Inscriptions return to your bag. Any that don’t fit fall at your feet."'}>
    <span class="disposal-mark" aria-hidden="true"><i></i><i></i></span>
    <span class="disposal-legend">Delete</span></div>`;
}
