"""MT Command Centre - user guide PDF (how and what for). Run: python make_guide.py <out.pdf>"""
import os
import sys
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (Image, KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle)
from reportlab.platypus.tableofcontents import TableOfContents

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'guide-screens')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(HERE), 'MT_Command_Centre_User_Guide.pdf')

pdfmetrics.registerFont(TTFont('UI', 'C:/Windows/Fonts/segoeui.ttf'))
pdfmetrics.registerFont(TTFont('UI-B', 'C:/Windows/Fonts/segoeuib.ttf'))
pdfmetrics.registerFont(TTFont('UI-I', 'C:/Windows/Fonts/segoeuii.ttf'))
pdfmetrics.registerFontFamily('UI', normal='UI', bold='UI-B', italic='UI-I', boldItalic='UI-B')

PLUM = colors.HexColor('#221B3A')
ACCENT = colors.HexColor('#4F46E5')
MUTED = colors.HexColor('#5B6075')
LINE = colors.HexColor('#E3E5EE')
SOFT = colors.HexColor('#F3F2FB')
WARN = colors.HexColor('#B45309')

base = ParagraphStyle('base', fontName='UI', fontSize=10, leading=14.5, textColor=colors.HexColor('#1E2030'), spaceAfter=5)
S = {
    'title': ParagraphStyle('title', parent=base, fontName='UI-B', fontSize=30, leading=36, textColor=PLUM, spaceAfter=10),
    'sub': ParagraphStyle('sub', parent=base, fontSize=13, leading=18, textColor=MUTED),
    'h1': ParagraphStyle('h1', parent=base, fontName='UI-B', fontSize=18, leading=23, textColor=PLUM, spaceBefore=4, spaceAfter=8),
    'h2': ParagraphStyle('h2', parent=base, fontName='UI-B', fontSize=12.5, leading=17, textColor=ACCENT, spaceBefore=8, spaceAfter=4),
    'p': base,
    'small': ParagraphStyle('small', parent=base, fontSize=8.5, leading=12, textColor=MUTED),
    'cap': ParagraphStyle('cap', parent=base, fontSize=8.5, leading=12, textColor=MUTED, alignment=TA_CENTER, spaceAfter=10),
    'cell': ParagraphStyle('cell', parent=base, fontSize=9, leading=12.5, spaceAfter=0),
    'cellb': ParagraphStyle('cellb', parent=base, fontName='UI-B', fontSize=9, leading=12.5, spaceAfter=0),
    'bul': ParagraphStyle('bul', parent=base, leftIndent=14, bulletIndent=3, spaceAfter=3),
    'num': ParagraphStyle('num', parent=base, leftIndent=18, bulletIndent=2, spaceAfter=3),
    'tip': ParagraphStyle('tip', parent=base, fontSize=9.5, leading=13.5, spaceAfter=0),
}


class Doc(SimpleDocTemplate):
    def afterFlowable(self, f):
        if isinstance(f, Paragraph) and f.style.name in ('h1', 'h2'):
            level = 0 if f.style.name == 'h1' else 1
            key = f'k{id(f)}'
            self.canv.bookmarkPage(key)
            self.canv.addOutlineEntry(f.getPlainText(), key, level=level, closed=level > 0)
            self.notify('TOCEntry', (level, f.getPlainText(), self.page, key))


story = []
P = lambda t, s='p': story.append(Paragraph(t, S[s]))


def H1(t):
    story.append(Paragraph(t, S['h1']))


def H2(t):
    story.append(Paragraph(t, S['h2']))


def bullets(items):
    for t in items:
        story.append(Paragraph(t, S['bul'], bulletText='•'))


def steps(items):
    for i, t in enumerate(items, 1):
        story.append(Paragraph(t, S['num'], bulletText=f'{i}.'))


def box(text, title='Tip', color=ACCENT):
    t = Table([[Paragraph(f'<b>{title}</b>  {text}', S['tip'])]], colWidths=[170 * mm])
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, -1), SOFT), ('LINEBEFORE', (0, 0), (0, -1), 3, color),
                           ('LEFTPADDING', (0, 0), (-1, -1), 9), ('RIGHTPADDING', (0, 0), (-1, -1), 9), ('TOPPADDING', (0, 0), (-1, -1), 6), ('BOTTOMPADDING', (0, 0), (-1, -1), 6)]))
    story.append(Spacer(1, 3))
    story.append(t)
    story.append(Spacer(1, 6))


def table(rows, widths, head=True):
    data = [[Paragraph(str(c), S['cellb'] if (head and r == 0) or (c_i == 0) else S['cell']) for c_i, c in enumerate(row)] for r, row in enumerate(rows)]
    t = Table(data, colWidths=[w * mm for w in widths], repeatRows=1 if head else 0)
    st = [('GRID', (0, 0), (-1, -1), 0.4, LINE), ('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 5), ('RIGHTPADDING', (0, 0), (-1, -1), 5),
          ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4)]
    if head:
        st += [('BACKGROUND', (0, 0), (-1, 0), SOFT)]
    t.setStyle(TableStyle(st))
    story.append(t)
    story.append(Spacer(1, 8))


def shot(name, caption, width=170):
    path = os.path.join(HERE, f'{name}.jpg')
    if not os.path.exists(path):
        return
    from PIL import Image as PI
    w, h = PI.open(path).size
    img = Image(path, width=width * mm, height=width * mm * h / w)
    t = Table([[img]], colWidths=[width * mm])
    t.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 0.6, LINE), ('LEFTPADDING', (0, 0), (-1, -1), 0), ('RIGHTPADDING', (0, 0), (-1, -1), 0), ('TOPPADDING', (0, 0), (-1, -1), 0), ('BOTTOMPADDING', (0, 0), (-1, -1), 0)]))
    story.append(KeepTogether([t, Paragraph(caption, S['cap'])]))


# ------------------------------------------------------------------ cover
story.append(Spacer(1, 45 * mm))
P('MT Command Centre', 'title')
P('User guide - what each screen is for, and how to use it', 'sub')
story.append(Spacer(1, 6 * mm))
P('Modern Trade (B2B) order to cash on SAP, in one app that needs no training: retailer POs from EDI and portals, sales orders, memos and returns, short-stock allocation, deliveries with shelf-life batch rules, ASN and DC appointments, invoices with IRN, stock transfers, payment matching, claims, the retailer scorecard and reports. Every SAP document is created, changed and displayed from here.')
story.append(Spacer(1, 10 * mm))
table([
    ['Open the app', 'Emami Apps → Sales → <b>MT Command Centre</b> (dev: dev.emamiapps.in/apps/mt-command-centre/)'],
    ['Works on', 'Phone (from 360 px wide), tablet and desktop - same app, same sign-in'],
    ['Version', 'Revision 2, December 2026 - running on demo data until the SAP service ZMT_O2C_SRV is activated'],
], [38, 132], head=False)
story.append(PageBreak())

# ------------------------------------------------------------------ contents
story.append(Paragraph('Contents', ParagraphStyle('toch', parent=S['h1'])))
toc = TableOfContents()
toc.levelStyles = [ParagraphStyle('t0', parent=base, fontName='UI-B', fontSize=10.5, leftIndent=0, spaceBefore=4),
                   ParagraphStyle('t1', parent=base, fontSize=9.5, leftIndent=14, spaceAfter=1)]
story.append(toc)
story.append(PageBreak())

# ------------------------------------------------------------------ 1
H1('1. What the app is for')
P('The MT Command Centre is the single place where the Modern Trade desk runs the whole order-to-cash cycle with hypermarkets, supermarkets, cash &amp; carry, eCommerce and quick-commerce platforms. Sales orders, deliveries, goods issue, invoices, memos and stock transfers are created, changed and displayed from the app, and every figure comes live from SAP.')
H2('What problems it solves')
table([
    ['Problem today', 'How the app handles it'],
    ['Retailer POs from EDI / portals rejected without a reason; exceptions chased by e-mail', '<b>Retailer POs (EDI)</b>: every PO line is checked in a fixed order (mapping, exclusion, sales status, MRP, freshness, price). Lines that fail go to a queue with the reason and one-tap decisions.'],
    ['Retailer PO files typed into SAP one by one', '<b>Upload customer POs</b>: drop the file as it is; products, DCs, prices and duplicates are checked, then all orders are created in one go.'],
    ['Not enough stock - who gets it is decided by phone', '<b>Backorder processing</b>: SAP-style Win / Gain / Redistribute / Fill / Lose rules decide; a second person approves; SAP is updated in one step.'],
    ['Near-expiry batches rejected at the DC', '<b>Batch selection rules</b>: shelf life at arrival, MRP and freshness decide the batches sent with the delivery.'],
    ['ASN, slots and GRN in Excel', '<b>ASN &amp; appointments</b>: ASN from the delivery; slot, vehicle, LR, GRN; short receipts open a dispute.'],
    ['SAP GUI needed for every document', '<b>Document drawer</b>: create, change, cancel and display orders, deliveries, invoices and STOs, with a check in SAP first.'],
    ['Payments hard to match; deductions pile up', '<b>Cash application</b> and <b>Claims &amp; deductions</b>, with scored matching and four-eyes approval.'],
], [58, 112])
H2('Who uses what')
table([
    ['Role (in the app)', 'Typical person', 'Can do'],
    ['View', 'Sales manager, KAM', 'Sees everything in their sales orgs / plants'],
    ['Order desk', 'MT coordinator, CS team', 'Retailer POs, uploads, orders, deliveries, ASNs, backorder runs, stock transfers'],
    ['Approver (HOD)', 'Head of MT / branch head', 'Approves BOP runs, memos and PO price exceptions; sets batch selection rules'],
    ['Finance', 'AR / collections', 'Invoices, payment matching, claims'],
    ['Admin', 'App owner', 'Everything, plus people, settings and retailer PO rules'],
], [36, 44, 90])
box('Anything that changes money or stock needs a second person to approve (four-eyes). The maker can never approve their own request. The app tells you when something waits for you.', 'Good to know')

# ------------------------------------------------------------------ 2
story.append(PageBreak())
H1('2. Getting started')
H2('Access')
steps([
    'Your admin grants <b>MT Command Centre</b> to you in Emami Apps Admin Center.',
    'In the app, the admin gives you a role under <b>Administration → People &amp; roles</b>, and if needed limits you to some sales organisations or plants.',
    'Open Emami Apps and tap the <b>MT Command Centre</b> tile under Sales. You are signed in with your Emami Microsoft account.',
])
H2('Finding your way')
bullets([
    '<b>Menu on the left</b>, grouped the way SAP order to cash runs: <b>Overview</b> and <b>My work</b> at the top; <b>Order to delivery</b> (Retailer POs, Upload customer POs, Sales orders, Supply protection, Backorder processing, Outbound deliveries, ASN &amp; appointments, Billing, Finished goods stock, Stock transfers, Document flow); <b>Cash</b> (Cash application, Claims &amp; deductions, Receivables); <b>Analyse &amp; govern</b> (Retailer scorecard, Reports, Batch selection rules, Administration).',
    'Each menu item has a one-line hint saying what it is for. <b>Back</b> at the top returns to Emami Apps.',
    'The <b>Mock data</b> pill at the top right means demo data: everything works, but nothing reaches SAP.',
    'SAP values always show as <b>Name (code)</b> - e.g. "MT Retailer A Hypermarkets Ltd (300010)", "Modern Trade (30)". Names come from SAP text tables; search works on either.',
    'Any document number is a link: it opens the <b>document drawer</b> with the document, its flow and what you may do with it.',
])
shot('phone', 'On a phone the same screens stack into cards; the menu opens from the top.', width=62)
H2('Your daily routine')
steps([
    '<b>Overview</b> - see where documents are waiting; click a step or a number to open the list behind it.',
    '<b>My work</b> - clear the tasks waiting for you, oldest and late first.',
    '<b>Retailer POs (EDI)</b> - decide the lines in the queues (price, stock, mapping).',
    '<b>Backorder processing</b> - if stock is short, run the plan and send it for approval.',
    '<b>Outbound deliveries</b> → <b>ASN</b> → <b>Billing</b> - ship, notify the DC, invoice.',
    '<b>Cash application</b> - upload the bank statement and approve matches. Weekly: <b>Retailer scorecard</b>.',
])

# ------------------------------------------------------------------ 3
story.append(PageBreak())
H1('3. Overview and My work')
H2('Overview')
P('<b>What for:</b> one look at the whole cycle - money, stock and where documents are stuck.')
shot('overview', 'Overview: ten key figures (each shows how it is calculated and the documents behind it), the order-to-cash steps with counts, the watch list and charts.')
bullets([
    '<b>Key figures</b> - order book, backorder value, stuck orders, case fill, line fill and OTIF, invoiced this month, overdue receivables, cash to apply, open deductions, stock in transit, IRN / e-way bill pending. Tap for how each is worked out and the documents behind it; its button opens the screen to act.',
    '<b>Order to cash - where documents are waiting</b> - step 1 Retailer PO exceptions, then uploaded POs, lines waiting for stock, ready to deliver, goods issue pending, ASN to send, to invoice. Red text means something needs a fix.',
    '<b>Watch list</b> - orders blocked, POs about to expire, late transfers. <b>Charts</b> - ordered against invoiced for 14 days.',
])
H2('How is this calculated? (every figure)')
P('Tap any key figure or percentage - on the Overview, the Retailer scorecard (all retailers, one retailer, one DC, ASN on time, short at GRN) and Receivables - '
  'and the app shows how it was worked out, with the real numbers, and the documents behind it.')
shot('basis', 'Case fill: the rule in plain words, the working (cases delivered ÷ cases on the PO = case fill) and every order behind it, misses first with the reason.', width=150)
bullets([
    '<b>The rule</b> in plain words, and the period it covers.',
    '<b>The working</b> with the real numbers, for example 8,692 ÷ 15,620 = 55.6 %. For a money figure, the parts it is made of.',
    '<b>The documents</b> one row each (order, invoice, STO ...), with what each row counts as. Rows that pull the figure down are flagged and listed first; <b>Only the flagged</b> shows just those.',
    'Tap a document number to open it. <b>Excel</b> downloads the rule, the working and the rows. The button at the bottom opens the screen where you act.',
])
P('<b>Reports:</b> the tiles above a report (open items, overdue, IRN pending ...) are buttons. Tap one and the table shows only the rows that make that tile, with their total; <b>Show all rows</b> goes back.')
shot('basis-report', 'Receivables ageing: tapping Overdue shows the six invoices that make ₹23.9 lakh, with their total.', width=140)

H2('My work')
P('<b>What for:</b> your to-do list across the whole app - approvals, blocks, late transfers, retailer PO decisions - oldest and late first, plus AI insight cards with one-tap actions.')
shot('mywork', 'My work: each task says what is wrong and opens the exact place to act.', width=140)

# ------------------------------------------------------------------ 4 retailer POs
story.append(PageBreak())
H1('4. Retailer POs (EDI)')
P('<b>What for:</b> POs that arrive by EDI, a portal bot or manual upload into SAP staging (ZB2B) become sales orders automatically - every hour from 06:00 to 22:00 and once at midnight. This screen shows what happened to each PO line, why, and lets you decide the exceptions.')
shot('retailer', 'Retailer POs: the run bar (last run, schedule, Run now), the queues as tabs, and every PO with its sales order and line counts.', width=140)
H2('Run now')
steps([
    'Tap <b>Run now</b>. The app first runs a <b>check</b>: nothing is saved, and you see what SAP will do with every waiting line (On the order / Not on the order, with the reason).',
    'Tap <b>Create sales orders</b> to go ahead, or Cancel. The job and Run now use the same SAP engine, so they always agree.',
])
H2('How each line is checked (the first failure decides)')
table([
    ['Check', 'If it fails', 'Where it goes'],
    ['1. Article mapped to an SAP material (RD master)', 'Left out of the order', 'Article not mapped'],
    ['2. Material not excluded for the customer (ZXL1)', 'On the order, rejected M1', 'Excluded / blocked'],
    ['3. Material open for sales (sales status)', 'Rejected M2', 'Excluded / blocked'],
    ['4. Stock at the MRP printed on the PO', 'Rejected M3', 'MRP / stock'],
    ['5. Fresh stock: shelf life left on the day it reaches the DC (today + transit days) at least the customer\'s %, earliest expiry first', 'Rejected M4', 'MRP / stock'],
    ['6. Price: Emami price (ZSLP) against the PO price (ZCMT) per piece, by the customer\'s rule', 'Rejected 12', 'Price exceptions'],
], [82, 42, 46])
P('Tap <b>Why?</b> on any line to see every check with its result. If stock exists at the PO MRP but SAP has no valid MRP record for it, SAP creates one for this PO only. If fresh stock covers only part of the quantity, the line stays on the order and SAP confirms the rest when stock arrives.', 'small')
H2('Deciding the exceptions')
shot('retailer-price', 'Price exceptions: Emami and PO price per piece, the difference, the line impact, and the four decisions.', width=140)
table([
    ['Queue', 'Decisions'],
    ['Price exceptions', '<b>Accept the PO price</b> (give a reason; a second person approves; SAP then removes the rejection and gives the difference as discount ZDO5) · <b>Remove the rejection</b> (approver) · <b>Ask retailer to amend</b> · <b>Keep rejected</b>'],
    ['MRP / stock', '<b>Find a substitute</b> - materials of the same CRS first, then the CRS codes authorised for it, each with fresh stock at the same MRP · <b>Use another material</b> (approver) · ask to amend · keep rejected. Possible until the line is in a delivery.'],
    ['Article not mapped', '<b>Map the article</b> to an SAP material (approver). The mapping is saved in the RD master, so the next PO with this article goes through on its own, and the line is added to the PO\'s order.'],
    ['Excluded / blocked', 'Shown for information: fix the exclusion or sales status in SAP if the line should be supplied.'],
], [36, 134])
H2('Customer rules (admin)')
shot('retailer-rules', 'Customer rules: how each retailer\'s POs are checked. Kept in SAP so the job and the app use the same settings.', width=140)
bullets([
    '<b>MRP check</b> on or off. <b>Price</b>: Emami price is final (default), zero tolerance, or a tolerance in rupees per piece (default ₹0.30).',
    '<b>PO value has GST</b>: when on, 18% GST is taken off the PO value before comparing prices.',
    '<b>Freshness at arrival</b> (%) and <b>transit days</b> to the DC; valid from / to dates. Tap <b>Save in SAP</b>.',
])

# ------------------------------------------------------------------ 5 upload
story.append(PageBreak())
H1('5. Upload customer POs')
P('<b>What for:</b> turn a retailer\'s PO file (any layout, Excel or CSV) into SAP sales orders without typing - for POs that do not come through EDI.')
shot('po', 'Upload customer POs: the file is read, each PO is checked; one PO needs a fix, two are ready to create.', width=140)
steps([
    'Drop the file on the box or tap <b>Choose file</b>. If the file has no customer column, pick the customer first. <b>Sample file</b> shows the idea.',
    'Columns are recognised (PO number, article, EAN, quantity, rate, DC, delivery date) and every product is mapped by our code, EAN or the retailer\'s article code.',
    'POs are grouped as <b>Needs a fix</b> (red, with the exact reason), <b>Ready to create</b> and <b>Sent</b>. Tap <b>Fix</b> to correct a PO.',
    'Tap <b>Check with SAP</b> to compare SAP prices and available quantities, then <b>Create N orders</b>.',
])
box('A PO number already used for the same customer is refused, and a delivery date in the past moves to tomorrow - so a PO uploaded twice never creates two orders.')

# ------------------------------------------------------------------ 6 sales orders
story.append(PageBreak())
H1('6. Sales orders and the document drawer')
P('<b>What for:</b> find, create and change sales orders, memos and returns - without SAP GUI.')
shot('orders', 'Sales orders: filters Open, Waiting for stock, PO expiring, On hold, All; the bar shows how much is delivered.', width=140)
H2('Tabs')
bullets([
    '<b>Sales orders</b> - search by customer, PO or order number. Tap an order to open it in the drawer: items, schedule lines, blocks, document flow, and the actions allowed now (change quantity or date, set or release a delivery block, reject an item with a reason).',
    '<b>Memos &amp; returns</b> - credit and debit memo requests and returns, with their state (waiting for goods, approval, to credit, credited).',
    '<b>Create</b> - a new sales order, a return against an invoice, a credit memo request or a debit memo request.',
])
shot('drawer', 'Create: choose what to create, then customer and sales area (Name (code) drop-downs from SAP) and items; the right panel checks in SAP before creating.', width=140)
H2('How every create or change works')
steps([
    'Fill the form - every field is a drop-down filled from SAP.',
    'Tap <b>Check in SAP</b>: SAP checks prices, credit, stock and master data and answers in plain words. Nothing is saved.',
    'Confirm to create. The document number appears at once and is a link to the new document.',
    'Credit and debit memo requests wait for a second person; the approver releases the billing block, then Billing creates the memo.',
    'Cancellations and reversals always ask for a reason, which is kept in the audit trail.',
])
box('Every create carries a one-time key: a double click or a network retry never makes a second document.', 'Safe by design')

H2('Returns against an invoice')
P('<b>What for:</b> take goods back from a retailer (damaged in transit, expired, wrong article or MRP, excess over PO, quality, recall) and credit them. '
  'This is the SAP standard return <b>with reference to the invoice</b> (VA01 order type RE, "Create with reference"; in S/4HANA, <i>Manage Customer Returns</i>). '
  'The invoice is the starting point, so nobody types products, batches or prices.')
shot('return-create', 'Sales orders &gt; Create &gt; Return against an invoice: find the invoice, enter what is coming back per line (never more than can still be returned), choose the reason.', width=150)
steps([
    'Open <b>Sales orders &gt; Create &gt; Return against an invoice</b> and give the invoice number. Or open any invoice in the app and tap <b>Return goods</b>.',
    'The app shows each invoice line with batch and expiry, the cases invoiced, the cases already returned and what <b>can still be returned</b>. Enter the return quantity, or tap <b>Return all</b>.',
    'Choose the <b>return reason</b>, add the retailer\'s debit note number, then <b>Check in SAP</b> and <b>Create return order</b>. The return is saved with <b>billing block 08</b>: no credit yet.',
    'When the goods arrive at the plant, the warehouse taps <b>Receive returned goods</b> and enters what physically arrived. SAP creates the returns delivery and books the cases into <b>blocked returns stock</b> (movement 651). Part of it can arrive later.',
    'A second person in finance taps <b>Approve the credit</b>. Never the person who created the return.',
    'Finance taps <b>Create returns credit</b>. The credit note (billing type ZBRE, with IRN) is <b>only for the cases received</b>, at the invoice price. If more cases arrive later, they are credited the same way.',
])
shot('return-doc', 'The return in the document drawer: four steps (return order, goods received, credit approved, credit note), the invoice it refers to, and what is received and credited per line.', width=150)
shot('return-receive', 'Receive returned goods: enter the cases that physically arrived; the credit follows these cases.', width=110)
shot('return-invoice', 'The invoice shows every return made against it, and the Return goods button. An invoice with a return cannot be cancelled until the return is settled.', width=150)
table([
    ['Rule', 'Why'],
    ['Customer, products, batch and price come from the invoice', 'The credit can only reverse what was sold, at the price it was sold.'],
    ['At most invoiced minus earlier returns, per line', 'Two returns can never take back the same cases.'],
    ['Credit only for cases received', 'No credit for goods that never came back. This is the most common leakage in MT returns.'],
    ['Four-eyes on the credit', 'The person who books a return cannot also approve its money.'],
    ['GST date shown on every return', 'A credit note must be issued by 30 November after the financial year of the invoice (CGST section 34). The app warns when the date has passed.'],
], [70, 100])
box('Returned cases stay in blocked returns stock until quality decides: back to free stock or scrap. The plant does this in SAP (MIGO) for now. '
    'A return is never a way to pay a scheme or price difference: use a credit memo request for money-only claims.', 'Good to know', WARN)

# ------------------------------------------------------------------ 7 BOP
story.append(PageBreak())
H1('7. Supply protection and backorder processing - who gets scarce stock')
P('Two tools, as in SAP S/4HANA advanced ATP. <b>Supply protection</b> works <i>before</i> orders are confirmed: it keeps stock for priority retailers so that other orders cannot use it up. <b>Backorder processing</b> works <i>after</i>: it re-shares what is already confirmed. Use both: protection prevents most shortages from hurting key accounts, BOP fixes the rest.')
H2('Supply protection')
P('<b>What for:</b> keep stock of a product in a plant for your priority retailers, for example key accounts during a festive month or a joint promotion, so that a small order from someone else confirmed first cannot take it.')
shot('protection', 'Supply protection: each protected product and plant, with what each group has used and has left this week and next week. "Needs attention" lists protection that is used up, running low or unused.', width=140)
table([
    ['Rule (same as S/4HANA)', 'What it means for you'],
    ['Groups in priority order', 'Each group is a set of retailers, customer groups, sales orgs or channels. An order counts for the highest group it matches.'],
    ['Higher groups come first', 'An order must leave what is kept for every <b>higher</b> group. It may use its own group\'s and lower groups\' stock. Orders in no group leave all of it.'],
    ['Per week or month', 'The quantity is kept for each week (Mon-Sun) or month of the requested delivery date. What is not ordered is freed when that week or month ends.'],
    ['Used by confirmed orders', 'Confirmed orders of the group use up its protection. A rejected or cancelled line gives it back at once.'],
    ['A minimum, not a cap', 'A group may order more than its protection, out of free stock. Protection never blocks the protected retailer.'],
    ['Log only / Protecting / Off', '<b>Log only</b> shows what would have been kept back but confirms as today. <b>Protecting</b> holds the stock back. Start every protection in Log only.'],
], [45, 125])
shot('protection-edit', 'Protect stock: material, plant, week or month, status and dates; then the groups from the top (highest priority) down, each with its quantity and who belongs to it.', width=120)
steps([
    'Supply protection → <b>Protect stock</b> (approvers). Choose the material and the plant, <b>Week</b> or <b>Month</b>, and leave the status on <b>Log only</b>.',
    'Add the groups, highest priority first, e.g. 1 Key accounts (customer group Z1) 300 cases a week, 2 Regional chains (Z2) 100. Use the arrows to change the order. Save.',
    'Watch it for one to two weeks: the bars show what each group used; Retailer POs and backorder plans say "would be kept for ..." where protection would have acted.',
    'When the numbers look right, change the status to <b>Protecting</b>.',
    '<b>What if I order?</b> shows for any retailer, product and quantity how much would be confirmed today and for whom stock is kept.',
])
box('Protect only scarce products, launches and promotion stock, not the whole range - protection is a reservation, and too much of it leaves stock standing while other channels wait. Agree the priorities with the sales heads of all channels.', 'Use it narrowly')
P('<b>Where it applies:</b> now in Retailer POs (lines show "Supply protection: N kept for ...") and in backorder plans. Orders keyed straight into SAP (VA01, EDI) follow the same rules once the SAP stock-check enhancement is switched on by the project team (chapter 17).')

H2('Backorder processing (BOP)')
P('<b>What for:</b> when orders are more than the stock, decide by agreed rules who gets it - like SAP S/4HANA backorder processing - with a second person approving before SAP changes.')
table([
    ['Tab', 'What it is'],
    ['BOP runs', 'Make a new plan (choose the variant, optionally plants and products) and see earlier runs and their state.'],
    ['BOP segments', 'Groups of order lines built from SAP fields (customer, customer group, channel, plant, material group, PO date ...), e.g. "Key accounts" = customer group Z1.'],
    ['BOP variants', 'The order of the segments and the strategy of each: <b>Win</b> (gets it all), <b>Gain</b> (keeps, gets more if possible), <b>Redistribute</b> (shares fairly), <b>Fill</b> (keeps at most what it has), <b>Lose</b> (gives back).'],
], [34, 136])
shot('bop', 'A plan: lines changing, cases gained and given back, by product; each line says which segment and strategy moved it.', width=140)
steps([
    'BOP runs → choose the variant → <b>Show me the plan</b>. Nothing changes in SAP yet.',
    'Read the plan ("Only lines that change" is on). Write why, and tap <b>Send for approval</b> - or <b>Discard</b>.',
    'The approver gets a task in My work and approves or sends it back with a note.',
    'The order desk sends it to SAP. The app first checks SAP has not changed since the plan was made.',
])
H2('How stock is shared - the five strategies')
P('Open <b>Backorder processing → How stock is shared</b> for the same pictures in the app. A BOP run puts all open lines of a material and plant in one <b>stock pool</b> (free stock plus what is already confirmed to those lines), then hands the pool out segment by segment, in the order of the variant. Stock given back by Redistribute, Fill or Lose goes back to the pool and is offered from the top again.')
shot('bop-flow', 'The order in which a BOP run serves the segments. Arrows down: stock handed out; the return path on the right: stock given back goes to Win first.', width=165)
table([
    ['Strategy', 'Gets more?', 'Can lose?', 'Use it for'],
    ['<b>Win</b>', 'Yes, all it needs', 'Never', 'Key accounts, promotion orders with penalty clauses'],
    ['<b>Gain</b>', 'Yes, if stock is left', 'Never', 'Important chains: keep what they have, top up when possible'],
    ['<b>Redistribute</b>', 'Maybe', 'Some (up to the fairness cap)', 'Everyone else, shared fairly'],
    ['<b>Fill</b>', 'Never', 'Some', 'Small orders that should keep part of their stock'],
    ['<b>Lose</b>', 'Never', 'All', 'Orders whose retailer PO has expired, or orders on hold'],
], [28, 34, 38, 70])
shot('bop-example', 'Worked example (illustration only, not SAP data): 140 PC wanted against 100 PC in stock.', width=165)
box('SAP S/4HANA advanced ATP has exactly five BOP strategies: Win, Gain, Redistribute, Fill and Lose. "Improve" is not one of them (it is not in SAP and would not exist after an S/4HANA move), so the app keeps the five. What "improve" usually means - give a line more stock if possible, never take any away - is <b>Gain</b>.', 'Why there is no "Improve"', WARN)

H2('How this works in our SAP (ECC) with retailer POs from the Z table')
P('Our ECC has no advanced ATP; the app adds the same two tools on top of standard SAP, with our own objects only (no change to standard SAP or to existing Z programs). Most retailer POs land in the Z table <b>ZB2B_PO_HEADER</b> and its lines; a background job turns them into sales orders on the schedule set in SM36 (today every 15 or 30 minutes). The aATP rules act at two points: <b>during</b> the job when each line is confirmed, and <b>after</b> the job on the orders it made.')
shot('bop-sap-path', 'From the retailer PO in the Z table to the delivery. The labels show what works today and what is still to be switched on.', width=165)
table([
    ['When', 'What happens', 'S/4HANA equivalent'],
    ['Every job run (15/30 min)', 'The job reads the new PO lines and checks article, price, MRP and freshness, as today.', 'Sales order creation'],
    ['Every job run - before confirming', '<b>Supply protection</b>: SAP\'s own availability check (our class ZCL_MT_SUPPLY_PROTECT, called from the availability user exit) leaves stock kept for higher-priority groups. A lower-priority PO gets only what is not protected; the rest stays on the order unconfirmed (backorder). The same rule applies to orders keyed in VA01. Starts in "Log only".', 'Supply protection / product allocation at order entry'],
    ['Every job run - order of processing', 'Proposed: the job takes the lines of one run in segment order (Win segments first), so that within one run a key account is confirmed before a small retailer - not just whoever was read first.', 'Priority at order entry'],
    ['Once or twice a day, before the delivery wave', '<b>BOP run</b> on the orders that exist: Win, Gain, Redistribute, Fill, Lose. It can be planned as an SM36 job after the order job, or made by the order desk in the app. A second person approves; then the new confirmations are written to the sales orders.', 'Backorder processing job + Monitor BOP Run'],
    ['Delivery job', 'Deliveries are created for what is confirmed, with batches by the batch selection rules.', 'Delivery creation'],
], [36, 98, 36])
box('Do not run BOP every 15 minutes with the order job. Each run can move confirmations that the retailer was already told about, and lines being picked are frozen anyway. In S/4HANA, too, BOP is scheduled as a periodic job (typically before delivery creation), while order entry is protected by supply protection.', 'How often')
P('<b>Status today:</b> the order job, the checks, the sales orders and the deliveries work today. Supply protection is built and is switched on by the project team (TVARVC ZMT_SP_ACTIVE, chapter 17). BOP plans and approval work in the app; writing the approved confirmations back to SAP is the SAP step still being built.')

H2('Run monitor - how the stock was allocated')
P('Like the S/4HANA "Monitor BOP Run" app, every plan shows how the stock was shared before anyone approves it:')
shot('bop-monitor', 'Run monitor: lines improved, worsened, unchanged, not processed and failed in SAP; where the stock went by strategy; and per strategy how many lines are confirmed in full, in part or not at all.', width=120)
table([
    ['Part', 'What it tells you'],
    ['Improved / Worsened / Unchanged', 'Lines that get more, give some back, or stay the same. <b>Not processed</b>: frozen (picked, blocked, appointment close) or in no segment. <b>Failed in SAP</b>: SAP refused the change (after sending).'],
    ['Where the stock went', 'The confirmed cases after the plan, split by Win, Gain, Redistribute, Fill, Lose and the lines kept as they are; and how much stays free in stock.'],
    ['Strategy table', 'For each strategy: lines, confirmed in full / in part / not at all, and cases before → after against the open quantity.'],
    ['Each line', 'Before → after, the segment and strategy that moved it, and why in plain words - including "Supply protection: N kept for Key accounts" where protection limited a gain.'],
], [45, 125])
P('Tap a box or a strategy row to list only those lines; tap a product to see that product alone.')
box('A plan never gives out more than the stock, never takes from goods already picked, never hands stock kept by supply protection to a lower group, and approvals expire after 8 hours.', 'Safe by design')

# ------------------------------------------------------------------ 8 deliveries & ASN
story.append(PageBreak())
H1('8. Outbound deliveries and ASN')
H2('Outbound deliveries')
P('<b>What for:</b> create the day\'s deliveries in bulk - one per DC and plant - with the right batches, then post goods issue.')
shot('deliveries', 'Ready to deliver: one card per DC and plant with value, due date and DC slot. "Show lines" lists the products and orders.', width=140)
steps([
    '<b>Ready to deliver</b>: tick the deliveries (or Select all). Tap <b>Check batches</b> to see, before anything is saved, which batches the batch selection rules choose and which lines would be held.',
    'Create the deliveries. Progress is shown; you can keep working. Each result shows the delivery number or SAP\'s message in plain words.',
    '<b>Deliveries &amp; goods issue</b>: tick the deliveries that have left and tap <b>Post goods issue</b>. Batch and expiry are shown for a last check.',
])
H2('ASN & appointments')
shot('asn', 'Dispatched deliveries without an ASN; Make ASN records slot, vehicle, transporter and LR.', width=140)
steps([
    '<b>Make ASN</b>: DC appointment (slot), vehicle number, transporter, LR / docket number.',
    'Move it along: <b>Mark as sent</b> → <b>Retailer confirmed</b> → <b>Goods received (GRN)</b>.',
    'At GRN enter the GRN number, date and cases short. Within the retailer\'s tolerance it is written off; above it a shortage dispute opens in Claims with the ASN, LR and GRN as proof.',
])

# ------------------------------------------------------------------ 9 billing & STO
story.append(PageBreak())
H1('9. Billing, finished goods stock and stock transfers')
H2('Billing')
P('<b>What for:</b> invoice everything that has left the plant, see the invoice register with e-invoice (IRN) status, and bill approved memos.')
shot('billing', 'Billing: To invoice, Invoice register, Memos to approve &amp; bill.', width=140)
bullets([
    '<b>To invoice</b> - tick the dispatched deliveries and create the invoices in one go.',
    '<b>Invoice register</b> - every invoice with IRN and e-way bill state; open one to display it, or cancel it with a reason.',
    '<b>Memos to approve &amp; bill</b> - approvers release the billing block; then the credit or debit memo is created. Returns appear here too, and are credited only for what was received.',
    'An invoice in the drawer has <b>Return goods</b>, which starts a return against it, and lists the returns already made against it.',
])
H2('Finished goods stock')
P('Menu <b>Finished goods stock</b> (also in <b>Reports → Stock</b>). Choose a plant; you see every finished good (material type <b>FERT</b>) and scheme material (<b>FRT2</b>) that has stock there, straight from SAP (MCHB batch stock, MARA, MCH1, MBEW, VBBE).')
shot('fg-stock', 'Stock by material: value, unrestricted, quality + blocked, held for customers and stock expiring in 90 days at the top; one line per material below.', width=165)
table([
    ['Column', 'What it means', 'From SAP'],
    ['Brand / SKU group', "Emami's brand and SKU group, shown as Name (code)", 'MARA-ZSALESBRAND (ZBRANDCODE), ZSKUGROUPCRS (ZSKUGRCODECRS)'],
    ['Unrestricted, Quality, Blocked', 'Stock by stock type', 'MCHB-CLABS, CINSM, CSPEM'],
    ['Other', 'Restricted, in transfer and returns blocked', 'MCHB-CEINM, CUMLM, CRETM'],
    ['Cases', 'Quantity in cases', 'MARM unit KAR'],
    ['On deliveries / Confirmed orders', 'Held for customers: open deliveries and confirmed open order lines', 'VBBE (deliveries J, orders C)'],
    ['Free to sell', 'Unrestricted less open deliveries less confirmed orders', 'calculated'],
    ['Nearest expiry, Days left, Shelf life %', 'From the batch dates; shelf life % = days left / total shelf life', 'MCH1-HSDAT, VFDAT; MARA-MHDHB'],
    ['MRP', 'MRP of the batch valid today', 'batch MRP condition (ZNMR / ZMRP)'],
    ['Value', 'Quantity x standard or moving price', 'MBEW'],
], [42 * mm, 70 * mm, 58 * mm])
P('<b>Batches and expiry</b> lists every batch with storage location, manufactured and expiry date, days left and a coloured expiry band (expired, 30, 60, 90, 180 days, more). The chips at the top filter both tabs: expiry band, <b>Quality / blocked only</b> and <b>Held for customers</b>; Find also searches brand and SKU group. Batches come 100 a page so a large plant opens at once; <b>Excel</b> always downloads every line in two sheets, with all the Emami brand fields.')
shot('fg-batches', 'Batches and expiry: batch, dates, days left and expiry band; sell the orange and red ones first.', width=165)
P('Tap a material to see its batches and <b>who is holding this stock</b>: each open delivery and sales order line with customer, date and quantity. The document number opens the document; <b>Material ledger</b> opens the ledger of that material.')
shot('fg-sheet', 'Material drill-down: batches and the deliveries and orders holding the stock.', width=150)
H2('Material ledger (T form)')
P('Tab <b>Material ledger (T form)</b>: choose plant and material, and if you like one storage location or batch, and a period (this month to last financial year, or your own dates). The ledger is built like an account: receipts on the left (Dr), issues on the right (Cr), opening stock b/d and closing stock c/d, both sides adding up to the same total. It is not the MB5B layout.')
shot('material-ledger', 'T form by movement type: opening stock, receipts and issues grouped by movement, closing stock.', width=165)
bullets([
    '<b>Every movement counts</b>: each SAP material document line (MSEG) is a receipt or an issue by its debit / credit sign, so standard and Emami movement types (9xx, X, Y, Z) are all included. Emami types are listed under their own text from T156T.',
    '<b>Material to material</b> (309 / 310) shows the other material; <b>physical inventory</b> (701 / 702) shows the inventory document; stock transfers show the other plant or storage location; sales issues show the customer and delivery.',
    '<b>Moves inside the plant</b> (storage location to storage location, stock type changes) add up to zero for the plant and are hidden; tick <b>Show moves inside the plant</b> to see them.',
    '<b>Opening stock</b> = stock in SAP today less the net movements from the start date, so it always agrees with SAP.',
    'Three views: <b>T form by movement type</b>, <b>T form, every document</b>, and <b>Date-wise with balance</b> (running stock after every line). Lines come 300 a page; totals are for the whole period. <b>Excel</b> and <b>PDF</b> give every line.',
    'The header shows the material type, Emami brand and SKU group of the material.',
])
H2('Stock transfers')
P('<b>What for:</b> move stock from factory to depot (STO) and follow it to the goods receipt - delivery, goods issue, tax invoice with IRN and e-way bill, receipt.')
shot('sto', 'Stock transport orders: each STO with its next step, expected arrival and progress; late ones are marked.', width=140)
bullets([
    '<b>Stock transport orders</b> - filters Open, Delivery created, In transit, Part received, Completed. Open an STO for its chain; the next step is one tap.',
    '<b>Suggested transfers</b> - where depots are short and factories have stock. <b>Create STO</b> - supplying plant, receiving plant, material, cases, date.',
    '<b>Lanes</b> - transit time and on-time record of each plant-to-depot lane. Partly received STOs can be closed short with a reason.',
])

# ------------------------------------------------------------------ 10 doc flow
story.append(PageBreak())
H1('10. Document flow')
P('<b>What for:</b> answer any "where is my order?" question - type any SAP document number (order, delivery, invoice, STO) and see the whole chain.')
shot('docflow', 'Document flow: find a document, or pick from the latest sales documents.', width=140)

# ------------------------------------------------------------------ 11 cash
H1('11. Cash')
H2('Cash application')
shot('cash', 'Cash application: each bank credit with its match score and status.', width=140)
steps([
    'Tap <b>Upload statement</b> (Excel / CSV from the bank).',
    'Every credit is matched to open invoices and scored out of 100 (invoice reference, payer, amount, UTR / remittance advice, timing). Tabs: To do, Sure matches, Waiting for approval, Over time, Posted.',
    'Open a payment, check the suggested invoices and the difference, then propose the match. A second finance person approves; after posting enter the clearing document.',
])
H2('Claims & deductions')
shot('claims', 'Claims: each retailer deduction with its reason, amount and evidence.', width=140)
P('Record every deduction - scheme, rate difference, shortage, damage / expiry, listing fees, fill-rate / OTIF penalty, QC reject. Tick the evidence as it arrives; accept (full or part) or reject with a note. A penalty on a PO we delivered on time and in full is marked <b>Can be contested</b>.')
H2('Receivables')
shot('receivables', 'Receivables: due and overdue per customer, oldest due date first. Ledger opens the customer\'s statement of account.', width=140)

H2('Customer ledger (T format)')
P('<b>What for:</b> the statement of account a retailer\'s finance team asks for, and the first thing to open when their books and ours disagree. '
  'It is the SAP customer line-item view (FBL5N with open and cleared items), laid out the way accounts are read in India.')
shot('ledger-t', 'Reports &gt; Cash &gt; Customer ledger: opening balance, debits, credits and closing balance on top; Dr and Cr sides below, each ending on the same total.', width=150)
steps([
    'Open <b>Reports &gt; Cash &gt; Customer ledger (T format)</b>, or tap <b>Ledger</b> next to a customer in <b>Receivables</b>.',
    'Choose the customer and the period: this month, last month, this quarter, this or last financial year, or your own dates (up to 3 years).',
    '<b>T format</b>: the <b>Dr</b> side lists the balance brought forward (if the retailer owed us), invoices and debit notes. The <b>Cr</b> side lists receipts, credit notes, returns credits and cancellations. '
    'The smaller side carries <b>Balance c/d</b>, so both sides add up to the same total.',
    '<b>Date-wise with balance</b> lists the same entries in date order with a running balance (Dr / Cr) after each one.',
    'Tap a document number to open the invoice or credit note. <b>Unpaid</b> marks invoices still open today.',
    '<b>PDF</b> opens the print window: choose <b>Save as PDF</b>. Only the statement is printed, Dr and Cr side by side. <b>Excel</b> downloads the date-wise statement.',
])
shot('ledger-statement', 'Date-wise with balance: every entry in date order with the balance after it.', width=150)
table([
    ['Figure', 'How it is worked out'],
    ['Opening balance', 'Everything posted to the customer before the start date (debits minus credits)'],
    ['Debits / Credits', 'Invoices and debit notes / receipts, credit notes, returns credits and cancellations posted in the period, incl. GST'],
    ['Closing balance', 'Opening + debits - credits. For a period ending today it equals what is still open on the account'],
], [45, 125])
box('A payment that settles an invoice less a credit note shows once, at the net amount received; the credit note shows on its own date. '
    'Down payments and other special items are not on the statement. They will be added if finance wants them.', 'Good to know', ACCENT)

# ------------------------------------------------------------------ 12 scorecard & reports
story.append(PageBreak())
H1('12. Retailer scorecard and Reports')
H2('Retailer scorecard')
shot('scorecard', 'Case fill, line fill, on time, in full and OTIF, the reasons orders missed, and each chain against its targets.', width=140)
table([
    ['Measure', 'How it is worked out'],
    ['Case fill', 'Cases delivered ÷ cases on the retailer PO. Lines we rejected count as not delivered (a duplicate order does not)'],
    ['Line fill', 'PO lines delivered in full ÷ PO lines - how retailers that count lines see us'],
    ['On time / In full / OTIF', 'Orders shipped by the requested date / complete / both'],
    ['ASN before slot · Short at GRN', 'ASNs sent before the DC slot · cases short ÷ cases sent'],
], [55, 115])
P('Choose 7, 30 or 90 days. Tap a chain for each DC and <b>What to fix</b>. Credit / debit memos and returns are not counted as orders. <b>Targets &amp; tolerances</b> (approvers): case fill, line fill and OTIF targets, GRN tolerance, transit days.')
H2('Reports')
shot('reports', 'Report catalogue by area; every report filters by date, customer and plant and exports to Excel.', width=140)
P('Order to delivery: Retailer PO to sales order, Order book, Stuck orders, Service level by customer, Delivery register, ASN &amp; GRN register, Billing register, Credit / debit memos &amp; returns. Stock: Finished goods stock, Material ledger (T form). Stock transfers: STO register, Stock in transit, Lane performance. Cash: Receivables ageing, Customer ledger (T format), Cash application, Claims &amp; deductions. Governance: Backorder runs, Customer PO exceptions. Document numbers in a report open the document; <b>Excel</b> downloads what you see. <b>Sort like an ALV grid</b>: click a column heading for ascending, again for descending, a third time for the original order; the arrow beside the heading shows the sort. The same works in the stock tables.')

# ------------------------------------------------------------------ 13 batch rules
story.append(PageBreak())
H1('13. Batch selection rules')
P('<b>What for:</b> Modern Trade DCs refuse stock with too little shelf life, another MRP, or a batch older than the last one received. These rules choose the batches the app sends with the delivery, so SAP never picks a near-expiry batch on its own.')
shot('rules', 'Rules are checked from the top; the first that fits the order line is used. Each reads in plain words.', width=140)
table([
    ['Part', 'What you choose'],
    ['Applies to', 'Which order lines - any order field with a condition (customer group Z1, channel 30, a customer ...). Empty = every order.'],
    ['A batch can be picked only if', 'Remaining shelf life (% or days) at arrival, batch age, expiry, MRP, stock status, storage location, plant, quantity.'],
    ['India options', 'Batch MRP must equal the PO MRP; never send a batch older than the last one this customer received.'],
    ['Which batch first', 'Earliest expiry first (FEFO), oldest made first (FIFO), latest expiry first, or your own order.'],
    ['Splitting', 'Most batches per line, least quantity from one batch; ship what qualifies or hold the line.'],
], [42, 128])
steps([
    'Tap <b>New batch selection rule</b> (approvers and admins), give it a clear name and fill the parts from the drop-downs.',
    '<b>Try it</b> on any order line ready to ship: you see the batches picked and every skipped batch with the reason.',
    '<b>Save rule</b>. It is used from the next delivery on.',
])
box('Shelf life is judged on the expected arrival date at the DC (today + transit days), because the DC checks at GRN. With no rule: unrestricted stock only, never expired, earliest expiry first.', 'Important')

# ------------------------------------------------------------------ 14 admin
H1('14. Administration (admins)')
shot('admin', 'People &amp; roles, Audit trail, System.', width=140)
bullets([
    '<b>People &amp; roles</b> - <b>Add a person</b> (email), tick the roles (View, Order desk, Approver (HOD), Finance, Admin) and if needed limit them to sales organisations or plants. Changes apply at once.',
    '<b>Audit trail</b> - every change and every SAP document: who, when, what. A check proves nothing was altered afterwards.',
    '<b>System</b> - where data comes from (demo / SAP), how documents are created, and how busy SAP is.',
])

# ------------------------------------------------------------------ 15 faq
story.append(PageBreak())
H1('15. Questions and answers')
table([
    ['Question', 'Answer'],
    ['A retailer PO line was rejected - why?', 'Open Retailer POs, find the PO and tap Why?. The failed check says exactly what was missing (mapping, MRP stock, freshness, price).'],
    ['Can I change a line after the order is created?', 'Yes, until the line is in a delivery: substitute, accept the PO price, remove the rejection.'],
    ['SAP did not answer in time - was the document created?', 'The result says so. Even if you retry, SAP will not create a second document for the same request.'],
    ['Why was a delivery line held?', 'No batch met the batch selection rule. Use Check batches or Try it to see the reasons.'],
    ['I cannot approve my own request', 'Correct - a different person must approve (four-eyes).'],
    ['The retailer says their balance differs from ours - where do I look?', 'Open their Customer ledger for the same period, download it as PDF or Excel and compare it line by line with their statement. The usual causes: a payment not yet applied, a claim deducted but not booked, an invoice they have not received (GRN pending).'],
    ['A retailer sends back goods - where do I start?', 'From the invoice they were billed on: Sales orders &gt; Create &gt; Return against an invoice, or Return goods on the invoice.'],
    ['Why is there no credit for the return yet?', 'The credit follows the goods receipt and a second person\'s approval. Receive the goods, have finance approve, then create the returns credit.'],
    ['The app says only N cases can still be returned', 'Earlier returns against the same invoice line already took back the rest.'],
    ['Someone cannot see a plant', 'Their scope in Administration does not include it.'],
    ['"Mock data" pill', 'SAP is not connected yet; documents are created in the demo only.'],
], [58, 112])

H1('16. Words used in the app')
table([
    ['Word', 'Meaning'],
    ['EDI / staging (ZB2B)', 'Retailer POs received electronically and held in SAP until the engine turns them into orders'],
    ['MRP', 'Maximum retail price printed on the pack and on the PO'],
    ['ZSLP / ZCMT / ZDO5', 'Emami selling price / customer PO price / discount for an agreed price difference'],
    ['CRS', 'Code that groups materials that can replace each other'],
    ['ASN / GRN', 'Advance shipping notice to the DC / the DC\'s goods received note'],
    ['STO', 'Stock transport order - plant to depot transfer'],
    ['FEFO / FIFO', 'First expiry first out / first in first out'],
    ['OTIF / Case fill / Line fill', 'On time in full / share of PO cases delivered / share of PO lines delivered in full'],
    ['Supply protection', 'Stock kept for priority customer groups per week or month (S/4HANA advanced ATP); lower groups and other orders cannot use it'],
    ['BOP', 'Backorder processing: segments, variants (Win, Gain, Redistribute, Fill, Lose) and runs'],
    ['IRN', 'Invoice reference number of the GST e-invoice'],
    ['Balance b/d, c/d', 'Brought down (from the previous period) and carried down (to the next): the opening and closing balance of the ledger'],
    ['Return with reference', 'A return order copied from the invoice it reverses (SAP order type RE); quantities are checked against the invoice'],
    ['Billing block 08', 'Holds the credit of a return until the goods are received and a second person approves'],
    ['Blocked returns stock (651)', 'Where returned goods are booked on receipt, until quality releases (453) or scraps (551) them'],
    ['Four-eyes', 'A second person must approve'],
], [45, 125])

H1('17. Going live with SAP (for the project team)')
P('The app runs on demo data until these are done (full detail in sap/README.md and docs/design/B2B_SO_LOGIC.md):')
steps([
    'ABAP: create the SAP objects (idempotency table, ZCL_MT_O2C_DOC, ZCL_MT_O2C_AMDP, CDS views and table functions).',
    'Retailer POs: rejection reasons M1-M4 (VOV3); tables ZMT_B2B_RULE / RES / RUN and VBAP-ZZMRP; class ZCL_MT_B2B_SO_ENGINE; corrected FM ZSD_MODERN_TRADE_ECOMM_BTCH_DT; job ZMT_B2B_SO_CREATE hourly plus midnight; stop the ZB2B_SALES_AUTO job.',
    'SEGW: create and register OData service ZMT_O2C_SRV; give the gateway user roles for the MT sales orgs and plants only.',
    'Azure SAP gateway: add the route for ZMT_O2C_SRV.',
    'Backend settings: MTCC_SOURCE=odata, gateway URL and user; keep MTCC_SAP_WRITES=off for testing, then switch on after sign-off.',
    'Set the real batch selection rules, customer PO rules and retailer targets; test one PO → order → delivery → goods issue → invoice end to end.',
    'Supply protection in SAP (docs/design/SUPPLY_PROTECTION.md): tables ZMT_SP_*, class ZCL_MT_SUPPLY_PROTECT, the call in the sales stock-check user exit (confirm the exit in EDS first), TVARVC ZMT_SP_ACTIVE left blank until tested; run every protection in Log only for one to two weeks before Protecting.',
    'Customer ledger (sap/README.md section 8): CDS ZI_MT_CustomerLedger and ZI_MT_CustomerMonthBalance with DCL on company code, entity sets CustomerLedgerSet and CustomerMonthBalanceSet; confirm document types and whether special items are wanted.',
    'Customer returns (sap/README.md section 7): CDS ZI_MT_InvoiceReturnable, entity set InvoiceReturnableSet; confirm return order type (billing block 08), copy control F2 to return (pricing type D), returns item category billing relevance A (credit = received), movement 651 and the returns storage location.',
    'Already live from SAP today: plants, customers and materials in the drop-downs (Logistic Hub service ZTMS_SRV, read only).',
])


def on_page(c, d):
    c.saveState()
    if d.page > 1:
        c.setFont('UI', 8)
        c.setFillColor(MUTED)
        c.drawString(20 * mm, 12 * mm, 'MT Command Centre - user guide')
        c.drawRightString(190 * mm, 12 * mm, f'Page {d.page}')
        c.setStrokeColor(LINE)
        c.line(20 * mm, 15 * mm, 190 * mm, 15 * mm)
    else:
        c.setFillColor(PLUM)
        c.rect(0, A4[1] - 18 * mm, A4[0], 18 * mm, fill=1, stroke=0)
        c.setFillColor(colors.white)
        c.setFont('UI-B', 11)
        c.drawString(20 * mm, A4[1] - 11 * mm, 'Emami Apps')
    c.restoreState()


doc = Doc(OUT, pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm, topMargin=18 * mm, bottomMargin=20 * mm,
          title='MT Command Centre - user guide', author='Emami Apps', subject='How and what for to operate MT Command Centre')
doc.multiBuild(story, onFirstPage=on_page, onLaterPages=on_page)
print('written', OUT)
