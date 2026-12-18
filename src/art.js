/* Small original illustrations for the fictional store, indexed by sample SKU. */
(() => {
  const art = [
    ['#f8eee5', '<path fill="none" stroke="#9b512a" stroke-width="5" d="M44 28c16-3 16 17-1 16"/><path fill="#cb7546" d="M12 20h34v20q0 10-11 10H23q-11 0-11-10z"/><ellipse cx="29" cy="20" rx="17" ry="5" fill="#e8a976"/><ellipse cx="29" cy="20" rx="14" ry="3" fill="#83412c"/><path d="M17 28q10 4 23 0" stroke="#e39f6f" stroke-width="2" fill="none"/>'],
    ['#efece6','<ellipse cx="32" cy="51" rx="15" ry="3" fill="#83633c"/><path fill="#ba8f50" d="M30 25h4v25h-4zM16 50q15-11 32 0Z"/><path fill="#34473e" d="M9 29q5-19 24-19t22 19Z"/><path fill="#f1c579" d="M9 29h46q-22 6-46 0"/><path d="M16 27q4-10 12-12" fill="none" stroke="#526257" stroke-width="3"/>'],
    ['#e6f1ee','<g transform="rotate(-12 32 32)"><rect x="15" y="10" width="34" height="44" rx="3" fill="#345f53"/><rect x="17" y="14" width="31" height="38" fill="#fff9e4"/><rect x="15" y="8" width="34" height="42" rx="3" fill="#68a08c"/><path stroke="#f9f5e2" stroke-width="3" d="M24 20h15"/><path stroke="#2b6154" stroke-width="2" d="M43 9v41"/></g>'],
    ['#f6efe1','<path d="M23 29V18q0-16 9-10q9-5 9 10v11" fill="none" stroke="#ab8554" stroke-width="3"/><path fill="#b29362" d="M13 21h38l3 30-6 5H16l-5-5z"/><path fill="#dfbd82" d="M12 21h36l1 34H14z"/><path d="M18 23v27m24-27v27" stroke="#c8a16f" stroke-width="1.5"/><circle cx="30" cy="36" r="7" fill="#386359"/><path stroke="#e4c897" stroke-width="2" d="M26 37l4-4 4 4"/>'],
    ['#e7effa','<rect x="25" y="6" height="11" width="14" rx="3" fill="#172d52"/><rect x="20" y="15" height="42" width="24" rx="8" fill="#5481b7"/><path stroke="#9db8cf" stroke-width="3" d="M25 22v24"/><path stroke="#395c92" stroke-width="2" d="M38 21v27"/>'],
    ['#faeae3','<path d="M26 9h12l-2 12c31 15 11 36-4 36S-3 36 28 21Z" fill="#bd6945"/><circle cx="32" cy="39" r="8" fill="#faeae3"/>'],
    ['#f2ede5','<g transform="rotate(32 32 32)"><rect x="27" y="3" width="10" height="26" rx="4" fill="#b68047"/><rect x="13" y="19" width="38" height="39" rx="8" fill="#c28d54"/><path d="M22 21v34m12-34v34m9-34v32" stroke="#e3ae73" stroke-width="2"/><circle cx="32" cy="9" r="2" fill="#f2ede5"/></g>'],
    ['#f1ebdd','<path d="M16 50 29 8l9 4-15 44zm16 2L44 9l7 3-12 44Z" fill="#d58034"/><path d="m21 50 13-43" stroke="#234f64" stroke-width="5"/>'],
    ['#fae9e5','<rect x="18" y="21" width="28" height="34" rx="4" fill="#da9277"/><ellipse cx="32" cy="21" rx="14" ry="4" fill="#f5b89f"/><path d="M32 21V10" stroke="#594b45" stroke-width="2"/>'],
    ['#e5ecee','<path fill="#7fa4ba" d="M12 15h40v35H12z"/><path d="M18 15v35m8-35v35m9-35v35M12 27h40M12 37h40" stroke="#e4edf5" stroke-width="2"/>'],
    ['#ebe8fa','<rect x="13" y="10" width="38" height="44" rx="5" fill="#7959ad"/><path d="M20 10v44m5-30h18" stroke="#e9d8fb" stroke-width="2"/>'],
    ['#ebebef','<rect x="8" y="17" width="48" height="32" rx="6" fill="#49566a"/><path d="M10 22h44M44 22v9" stroke="#d7b16e" stroke-width="2"/>']
  ];
  globalThis.productImage = (sku,sample) => {
    const [bg,shape] = (sample && art[Number(sku.slice(-2))-1]) || ['#e9edfa','<path d="M10 22 32 11l22 11v22L32 55 10 44Zm0 0 22 11 22-11M32 33v22" fill="none" stroke="#6374ae" stroke-width="3"/>'];
    return '<svg class="thumb" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="13" fill="'+bg+'"/>'+shape+'</svg>';
  };
})();
