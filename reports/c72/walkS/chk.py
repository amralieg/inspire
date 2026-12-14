import sys,re
from pptx import Presentation
from pptx.util import Emu
from pypdf import PdfReader
import openpyxl
d='files/dl_S_desktop_D_'
p=Presentation(d+'3_Retail_walk_deck.pptx'); print('PPTX slides',len(p.slides))
kinds={}
for i,s in enumerate(p.slides,1):
    for sh in s.shapes: kinds[sh.shape_type]=kinds.get(sh.shape_type,0)+1
print(kinds)
txt=' '.join(sh.text_frame.text for s in p.slides for sh in s.shapes if sh.has_text_frame)
for c in ('catalog','strategy'):
    r=PdfReader(d+('1_Retail_walk_catalog.pdf' if c=='catalog' else '2_Retail_walk_strategy.pdf')); print(c,'pdf pages',len(r.pages))
ids=['AI005UC%03d'%i for i in range(1,14)]
cat=' '.join(pg.extract_text() for pg in PdfReader(d+'1_Retail_walk_catalog.pdf').pages)
wb=openpyxl.load_workbook(d+'0_Retail_walk_use_cases.xlsx'); print('xlsx sheets',[(ws.title,ws.max_row,ws.max_column) for ws in wb])
x=' '.join(str(c.value) for ws in wb for row in ws.iter_rows() for c in row if c.value)
print('ids in pptx',sum(i in txt for i in ids),'catalog pdf',sum(i in cat for i in ids),'xlsx',sum(i in x for i in ids))
