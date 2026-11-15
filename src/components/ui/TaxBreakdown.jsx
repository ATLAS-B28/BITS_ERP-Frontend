import { formatCurrency } from '../../utils/helpers';

const nz = (v) => v != null && parseFloat(v) > 0;

export function TaxBreakdown({ order }) {
  if (!order || order.subtotal == null) return null;

  return (
    <div className="border-t border-gray-100 pt-3 mt-3 text-sm">
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
        Tax Breakdown (INR)
      </p>

      <div className="flex flex-col gap-1">
        <Row label="Subtotal" value={order.subtotal} />
        {nz(order.cgstAmount) && <Row small label="CGST" value={order.cgstAmount} />}
        {nz(order.sgstAmount) && <Row small label="SGST" value={order.sgstAmount} />}
        {nz(order.igstAmount) && <Row small label="IGST" value={order.igstAmount} />}
        {nz(order.taxTotal) && <Row label="Total GST" value={order.taxTotal} />}
        {nz(order.tdsAmount) && (
          <Row small red label={`TDS deducted (${order.tdsCategory})`}
            value={order.tdsAmount} negative />
        )}
        {order.isExport && (
          <p className="text-xs text-blue-600">Export order — GST zero-rated</p>
        )}
        <div className="flex justify-between font-bold text-gray-900
          border-t border-gray-200 pt-2 mt-1">
          <span>Grand Total</span>
          <span>{formatCurrency(order.grandTotal ?? order.totalAmount)}</span>
        </div>
        {order.currency && order.currency !== 'INR' && (
          <p className="text-xs text-gray-400 text-right">
            Entered in {order.currency} @ ₹{parseFloat(order.exchangeRate).toFixed(2)}
          </p>
        )}
        {order.isInterstate && (
          <p className="text-xs text-gray-400 text-right">Interstate — IGST applied</p>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, small, red, negative }) {
  return (
    <div className={`flex justify-between
      ${small ? 'text-xs' : ''} ${red ? 'text-red-600' : 'text-gray-600'}`}>
      <span>{label}</span>
      <span>{negative ? '− ' : ''}{formatCurrency(value)}</span>
    </div>
  );
}
