/** Top line of a paper receipt: place on the left, time or number on the right. */
export function ReceiptHead({ left, right }: { left: string; right: string }) {
  return (
    <>
      <div className="flex justify-between text-[0.6875rem] font-semibold text-sub"><span>{left}</span><span>{right}</span></div>
      <div className="receipt-rule my-4" />
    </>
  );
}
