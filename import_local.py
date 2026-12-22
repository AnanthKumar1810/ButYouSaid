"""In-memory PDF text extraction and optional local English OCR."""
import subprocess
import fitz
from io import BytesIO
from PIL import Image

def ocr(image):
    try:
        proc = subprocess.run(['tesseract','stdin','stdout','-l','eng','--psm','6'],
                              input=image,capture_output=True,timeout=15,check=True)
    except (OSError,subprocess.SubprocessError):
        raise ValueError('Install Tesseract with English data or paste the text.') from None
    text = proc.stdout.decode('utf8').strip()
    if not text:
        raise ValueError('No readable text. Check the scan or paste the text.')
    return text

def extract(body):
    pages, scanned = [], []
    if body.startswith(b'%PDF-'):
        with fitz.open(stream=body,filetype='pdf') as doc:
            if doc.needs_pass or not 1<=len(doc)<=25:
                raise ValueError('Use an unlocked PDF with 1 to 25 pages.')
            for i,page in enumerate(doc):
                text=page.get_text('text',sort=True).strip()
                if not text:
                    if page.rect.get_area()*4>16_000_000 or len(scanned)>=6:
                        raise ValueError('Reduce page size or split the file into 6 scanned pages.')
                    text=ocr(page.get_pixmap(matrix=fitz.Matrix(2,2)).tobytes('png'))
                    scanned.append(i+1)
                pages.append(text)
    else:
        with Image.open(BytesIO(body),formats=['JPEG','PNG']) as im:
            if im.width*im.height>16_000_000:
                raise ValueError('Image exceeds 16 megapixels.')
            image=BytesIO()
            im.convert('RGB').save(image,'PNG')
            pages.append(ocr(image.getvalue()))
            scanned.append(1)
    text='\n\n'.join(pages)
    if len(text)>60000:
        raise ValueError('Split this text into sections under 60,000 characters.')
    return dict(text=text,ocrPages=scanned,pages=len(pages))
