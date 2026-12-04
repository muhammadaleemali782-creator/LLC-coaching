/**
 * Temporarily enables printing ONLY for official L.C.C. receipts & certificates
 * marked with `.print-allowed` while keeping global screenshot/print restrictions intact.
 */
export const triggerOfficialPrint = (): void => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  document.body.classList.add('allow-official-print');
  window.print();
  setTimeout(() => {
    document.body.classList.remove('allow-official-print');
  }, 800);
};
