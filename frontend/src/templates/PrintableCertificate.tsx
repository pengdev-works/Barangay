import { useState } from 'react';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { Download } from 'lucide-react';

interface CertificateTemplateProps {
  request: {
    referenceNumber: string;
    purpose: string;
    releasedAt?: string | null;
    createdAt: string;
    orNumber?: string | null;
    barangay: { name: string; address: string };
    documentType: {
      name: string;
      templateKey: string;
      templatePdfUrl?: string | null;
    };
    resident: {
      firstName: string;
      middleName?: string | null;
      lastName: string;
      suffix?: string | null;
      address: string;
      purokOrSitio: string;
      civilStatus: string;
    };
    approvedBy?: {
      firstName: string;
      lastName: string;
      signatureUrl?: string | null;
    } | null;
  };
}

async function dataUrlToBytes(dataUrl: string): Promise<Uint8Array> {
  const res = await fetch(dataUrl);
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

export function PrintableCertificate({ request }: CertificateTemplateProps) {
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const fullName = [
    request.resident.firstName,
    request.resident.middleName,
    request.resident.lastName,
    request.resident.suffix,
  ]
    .filter(Boolean)
    .join(' ');

  const issueDate = new Date(request.releasedAt || request.createdAt).toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const captainName = request.approvedBy
    ? `${request.approvedBy.firstName} ${request.approvedBy.lastName}`
    : 'Punong Barangay';

  const handleDownloadStampedPdf = async () => {
    if (!request.documentType.templatePdfUrl) return;
    setDownloadingPdf(true);
    try {
      const pdfBytes = await dataUrlToBytes(request.documentType.templatePdfUrl);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const pages = pdfDoc.getPages();
      const firstPage = pages[0];
      const { width } = firstPage.getSize();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      // Stamp Official Municipal Seal at top-right
      try {
        const sealRes = await fetch('/lapaz-logo.jpg');
        const sealBytes = new Uint8Array(await sealRes.arrayBuffer());
        const sealImg = await pdfDoc.embedJpg(sealBytes);
        firstPage.drawImage(sealImg, {
          x: width - 92,
          y: firstPage.getHeight() - 92,
          width: 60,
          height: 60,
          opacity: 0.92,
        });
      } catch {
        // Seal fallback if unavailable
      }

      // Stamp Captain's Online Signature at bottom-right
      if (request.approvedBy?.signatureUrl) {
        try {
          const sigBytes = await dataUrlToBytes(request.approvedBy.signatureUrl);
          const isPng = request.approvedBy.signatureUrl.startsWith('data:image/png');
          const sigImg = isPng
            ? await pdfDoc.embedPng(sigBytes)
            : await pdfDoc.embedJpg(sigBytes);
          firstPage.drawImage(sigImg, {
            x: width - 210,
            y: 78,
            width: 140,
            height: 48,
          });
        } catch {
          // Skip if image format unsupported
        }
      }

      // Stamp verification block & Captain name at bottom
      firstPage.drawText(`Issued To: ${fullName.toUpperCase()}`, {
        x: 42,
        y: 88,
        size: 8.5,
        font: boldFont,
        color: rgb(0.06, 0.16, 0.29),
      });
      firstPage.drawText(`Purpose: ${request.purpose}`, {
        x: 42,
        y: 76,
        size: 8,
        font,
        color: rgb(0.2, 0.25, 0.33),
      });
      firstPage.drawText(
        `Ref: ${request.referenceNumber}${request.orNumber ? ` | OR#: ${request.orNumber}` : ''} | Issued: ${issueDate}`,
        {
          x: 42,
          y: 64,
          size: 7.5,
          font,
          color: rgb(0.35, 0.4, 0.48),
        }
      );

      firstPage.drawText(captainName.toUpperCase(), {
        x: width - 210,
        y: 64,
        size: 9,
        font: boldFont,
        color: rgb(0.06, 0.16, 0.29),
      });
      firstPage.drawText('Punong Barangay (Digitally Signed)', {
        x: width - 210,
        y: 53,
        size: 7.5,
        font,
        color: rgb(0.35, 0.4, 0.48),
      });

      const signedBytes = await pdfDoc.save();
      const blob = new Blob([new Uint8Array(signedBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${request.referenceNumber}-signed.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-4">
      {request.documentType.templatePdfUrl && (
        <div className="no-print max-w-3xl mx-auto bg-blue-50 border border-blue-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Official Barangay PDF Template Attached
            </div>
            <div className="text-xs text-slate-600">
              Download the uploaded PDF stamped with the Official Seal, Captain E-Signature, and
              Reference No.
            </div>
          </div>
          <button
            type="button"
            disabled={downloadingPdf}
            onClick={handleDownloadStampedPdf}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f294a] hover:bg-[#163b6b] disabled:opacity-60 text-white px-4 py-2 text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            {downloadingPdf ? 'Generating Signed PDF...' : 'Download Signed & Sealed PDF'}
          </button>
        </div>
      )}

      <div className="relative bg-white border-2 border-slate-800 p-4 sm:p-10 max-w-3xl mx-auto text-slate-900 font-serif overflow-hidden">
        {/* Subtle Official Seal Watermark */}
        <img
          src="/lapaz-logo.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-52 h-52 sm:w-72 sm:h-72 rounded-full object-cover opacity-[0.07]"
        />

        <div className="relative z-10">
          <div className="text-center border-b-2 border-slate-800 pb-4 mb-6 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <img
              src="/lapaz-logo.jpg"
              alt="Municipality of La Paz Seal"
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border border-slate-300"
            />
            <div>
              <p className="text-xs uppercase tracking-widest">Republic of the Philippines</p>
              <p className="text-xs uppercase tracking-widest">
                Province of Abra • Municipality of La Paz
              </p>
              <h2 className="text-base sm:text-lg font-bold uppercase mt-1">{request.barangay.name}</h2>
              <p className="text-xs text-slate-600">{request.barangay.address}</p>
            </div>
          </div>

          <h3 className="text-center text-xl sm:text-2xl font-bold uppercase tracking-wider underline mb-6 sm:mb-8">
            {request.documentType.name}
          </h3>

          <p className="text-sm font-semibold mb-4">TO WHOM IT MAY CONCERN:</p>

          <p className="text-base leading-relaxed text-justify indent-8 mb-6">
            THIS IS TO CERTIFY that <strong>{fullName.toUpperCase()}</strong>, of legal age,{' '}
            {request.resident.civilStatus.toLowerCase()}, Filipino citizen, is a bonafide resident of{' '}
            {request.resident.purokOrSitio}, {request.resident.address}, {request.barangay.name}, La
            Paz, Abra.
          </p>

          {request.documentType.templateKey === 'CERTIFICATE_OF_INDIGENCY' ? (
            <p className="text-base leading-relaxed text-justify indent-8 mb-6">
              This further certifies that the above-named person belongs to an indigent family in
              this barangay and has no sufficient regular income.
            </p>
          ) : request.documentType.templateKey === 'CERTIFICATE_OF_RESIDENCY' ? (
            <p className="text-base leading-relaxed text-justify indent-8 mb-6">
              This further certifies that the above-named person has been residing in this barangay
              and is known to be a law-abiding citizen of good standing in the community.
            </p>
          ) : (
            <p className="text-base leading-relaxed text-justify indent-8 mb-6">
              Based on the records of this office, the above-named person is of good moral character
              and has no derogatory record on file in this barangay.
            </p>
          )}

          <p className="text-base leading-relaxed text-justify indent-8 mb-8">
            This certification is issued upon the request of the interested party for{' '}
            <strong>{request.purpose}</strong>. Issued this <strong>{issueDate}</strong> at{' '}
            {request.barangay.name}, La Paz, Abra.
          </p>

          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-6 mt-10 sm:mt-12 pt-6">
            <div className="text-xs text-slate-600 space-y-1">
              <div className="inline-flex items-center gap-1.5 border border-slate-400 rounded px-2.5 py-1 bg-slate-50/80 mb-2">
                <img
                  src="/lapaz-logo.jpg"
                  alt="Official Seal"
                  className="w-5 h-5 rounded-full object-cover"
                />
                <span className="font-sans text-[10px] font-semibold uppercase tracking-wide text-slate-700">
                  Official Barangay Seal
                </span>
              </div>
              <div>Ref. No.: {request.referenceNumber}</div>
              {request.orNumber && <div>O.R. No.: {request.orNumber}</div>}
            </div>

            <div className="text-center sm:min-w-[230px]">
              {request.approvedBy?.signatureUrl && (
                <div className="flex justify-center -mb-2">
                  <img
                    src={request.approvedBy.signatureUrl}
                    alt="Punong Barangay E-Signature"
                    className="h-14 max-w-[180px] object-contain"
                  />
                </div>
              )}
              <div className="border-t border-slate-800 pt-1 font-bold uppercase text-sm">
                {captainName}
              </div>
              <div className="text-xs text-slate-600">Punong Barangay</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
