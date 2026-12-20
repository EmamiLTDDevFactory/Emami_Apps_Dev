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
P('Modern Trade (B2B) order to cash on SAP: retailer POs, sales orders, short-stock allocation, deliveries with shelf-life batch rules, goods issue, ASN and DC appointments, invoices, payment matching, claims and the retailer scorecard - in one app that needs no training.')
story.append(Spacer(1, 10 * mm))
table([
    ['Open the app', 'Emami Apps → Sales → <b>MT Command Centre</b> (dev: dev.emamiapps.in/apps/mt-command-centre/)'],
    ['Works on', 'Phone (from 360 px wide), tablet and desktop - same app, same sign-in'],
    ['Version', 'December 2026 - running on demo data until the SAP service ZMT_O2C_SRV is activated'],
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
P('The MT Command Centre is the single place where the Modern Trade desk runs the whole order-to-cash cycle with chains such as hypermarkets, supermarkets, cash &amp; carry, eCommerce and quick-commerce platforms. Every SAP document - sales order, delivery, goods issue, invoice - is created from the app in bulk, and every figure comes live from SAP.')
H2('What problems it solves')
table([
    ['Problem today', 'How the app handles it'],
    ['Retailer POs typed into SAP one by one', 'Upload the retailer\'s PO file as it is; the app reads article codes or EAN, finds the DC, checks price and duplicates with SAP and creates all orders in one go.'],
    ['Not enough stock - who gets it is decided by phone', 'Short stock: rules decide (key accounts first, fair share for the rest); a second person approves; SAP is updated in one step.'],
    ['ECC picks near-expiry batches; DCs reject them at GRN', 'Stock pick rules choose the batches (shelf life, MRP, freshness) and pass them to SAP with the delivery.'],
    ['ASN / appointments tracked in Excel', 'ASN made from the delivery; slot, vehicle, LR and GRN recorded; short receipts open a dispute automatically.'],
    ['Payments hard to match; deductions pile up', 'Bank statement upload, scored matching, four-eyes approval; claims and penalties with evidence checklists.'],
    ['No view of how retailers rate us', 'Retailer scorecard: fill rate, on time, in full, OTIF per chain and DC, with the reasons for each miss.'],
], [62, 108])
H2('Who uses what')
table([
    ['Role (in the app)', 'Typical person', 'Can do'],
    ['View', 'Sales manager, KAM', 'See everything in their sales orgs / plants'],
    ['Order desk (operator)', 'MT coordinator, CS team', 'Upload POs, create orders, deliveries, goods issue, ASN; make short-stock plans'],
    ['Approver', 'HOD / branch head', 'Approve short-stock plans; set stock pick rules and retailer targets'],
    ['Finance', 'AR / collections', 'Invoices, payment matching, claims and penalties'],
    ['Admin', 'App owner', 'Everything, plus People &amp; settings'],
], [42, 45, 83])
box('Approvals always need a different person from the maker (four-eyes). The app tells you when something waits for you - you never have to look for it.', 'Good to know')

# ------------------------------------------------------------------ 2
story.append(PageBreak())
H1('2. Getting started')
H2('Access')
steps([
    'Your admin grants <b>MT Command Centre</b> to you in Emami Apps Admin Center.',
    'In the app, the admin gives you a role (Order desk, Approver, Finance) under <b>People &amp; settings</b>, and if needed limits you to some sales organisations or plants.',
    'Open Emami Apps and tap the <b>MT Command Centre</b> tile. You are signed in with your Emami Microsoft account - no separate password.',
])
H2('Finding your way')
bullets([
    '<b>Desktop:</b> menu on the left - Home, Orders, Short stock, Dispatch, Money, Retailer scorecard, People &amp; settings.',
    '<b>Phone:</b> five tabs at the bottom (Home, Orders, Short stock, Dispatch, Money); scorecard and settings are under your initials at the top right.',
    'Details open in a panel (desktop) or a sheet from the bottom (phone). Close it to come back to where you were.',
    'A pink band at the top means <b>demo data</b>: everything works, but nothing reaches SAP.',
    'SAP values are shown as <b>Name (code)</b> - e.g. "MT Key Account (Z1)", "Retailer A DC Kolkata (400102)", "plant CFA Kolkata (Dankuni) (2101)" - so you can recognise them by either. Names come from SAP\'s own text tables; you can search by name or code.',
])
H2('Your daily routine (10 minutes)')
steps([
    '<b>Home</b> - work through "What needs you today" and the insight cards; each button opens exactly the list to act on.',
    '<b>Orders → Upload customer POs</b> - upload the day\'s retailer POs, fix any red points, create the orders.',
    '<b>Short stock</b> - if stock is short, make a plan, send it for approval; approver approves; send to SAP.',
    '<b>Dispatch → Ready to ship</b> - select and create the deliveries; post goods issue; make the ASNs.',
    '<b>Money</b> - create invoices for dispatched deliveries; upload the bank statement and approve matches.',
    'Weekly: <b>Retailer scorecard</b> - check chains below target and fix the main reason.',
])

# ------------------------------------------------------------------ 3 home
story.append(PageBreak())
H1('3. Home - what needs you today')
P('<b>What for:</b> one look tells you what to do now. Nothing to search, no reports to run.')
shot('home', 'Home: four key figures and AI insight cards, each with a one-tap action.')
H2('What you see')
bullets([
    '<b>Key figures</b> - open orders and their value, order fill rate (confirmed against ordered), dispatched today, overdue from retailers.',
    '<b>To-dos</b> - plans waiting for your approval, approved plans to send to SAP, uploaded POs ready or needing a fix, payment matches to approve.',
    '<b>Insights for you</b> - worked out from live orders, stock and payments, sorted by urgency (Act now, Today, This week) and the money at stake.',
])
H2('Insights and what to do')
table([
    ['Insight', 'Meaning', 'Button takes you to'],
    ['POs expire in 2 days', 'Not yet shipped; the DC refuses goods after expiry', 'Those orders - ship first or ask for an extension'],
    ['Deliveries can be created now', 'Stock is confirmed for lines due today / tomorrow', 'Dispatch → Ready to ship'],
    ['Orders waiting for stock', 'Unconfirmed demand by product and plant', 'Short stock → make a plan'],
    ['Stock below 60% shelf life', 'MT DCs will refuse it; sell it elsewhere in time', 'Stock pick rules / liquidation'],
    ['DC slot without goods issue', 'Appointment soon but goods have not left', 'Dispatch → Goods issue'],
    ['Dispatched but not invoiced', 'Revenue not yet billed', 'Money → To invoice'],
    ['Credit block / overdue', 'Orders held, cash late', 'Money → Due from customers'],
    ['Payments waiting too long / sure matches', 'Unapplied cash keeps customers on hold', 'Money → Match payments'],
    ['Retailers below fill-rate / OTIF target', 'Penalty and delisting risk', 'Retailer scorecard'],
], [50, 62, 58])

# ------------------------------------------------------------------ 4 orders
story.append(PageBreak())
H1('4. Orders')
H2('Customer orders')
P('<b>What for:</b> find any order and see its whole story - order, delivery, goods issue, invoice, payment - on one timeline.')
shot('orders', 'Customer orders: customer name with its SAP code; quick filters Open, Waiting for stock, PO expiring, On hold, All.')
steps([
    'Type a customer name or code, PO or order number in the search box, or use a filter chip.',
    'The bar on each card shows how much is delivered; the badge shows the status (Stock confirmed, Part stock, Waiting for stock, Part delivered, Delivered).',
    'Tap an order to open its flow: every document with its number and date, so you can answer a retailer\'s question at once.',
])
H2('Upload customer POs')
P('<b>What for:</b> turn retailer PO files into SAP sales orders without typing - any retailer, any layout.')
shot('po', 'Upload customer POs: drop the file from the retailer portal; a sample file shows the idea.')
steps([
    'Download the PO from the retailer portal (Excel or CSV) and drop it on the box, or tap <b>Choose file</b>. If the file has no customer column, pick the customer first.',
    'The app recognises the columns (PO number, article, EAN, quantity, rate, DC, delivery date) and maps each product: by our material code, by EAN, or by the retailer\'s own article code (customer-material info in SAP).',
    'POs are grouped as <b>Needs a fix</b> (red), <b>Ready</b> and <b>Sent</b>. Red points say exactly what is wrong: product not recognised, DC not found, PO already used, PO expired, more than 100 lines.',
    'Tap <b>Fix</b> to correct a PO; it is checked again when you save. Amber notes are warnings (e.g. not whole cases - use <b>Round to full cases</b>).',
    'Select the ready POs and tap <b>Check with SAP</b>: SAP prices and available quantities are compared (price differences above 2% are shown).',
    'Tap <b>Create N orders</b>. The orders are created in the background; each PO shows its sales order number when done.',
])
box('A delivery date in the past is moved to tomorrow automatically, and a PO number already used for the same customer is refused - so a PO uploaded twice never creates two orders.')

# ------------------------------------------------------------------ 5 short stock
story.append(PageBreak())
H1('5. Short stock - who gets scarce stock')
P('<b>What for:</b> when orders are more than the stock, decide fairly and by agreed rules who gets it - like SAP S/4HANA backorder processing - with a second person approving before SAP changes.')
H2('The three parts')
table([
    ['Tab', 'What it is', 'Example'],
    ['BOP segments', 'Groups of order lines built from SAP fields picked in drop-downs (customer, customer group, channel, plant, material group, PO date ...). Values and names come live from SAP.', '"Key accounts" = customer group Z1; "Regional chains" = Z2'],
    ['BOP variants', 'The order of the segments and the SAP BOP strategy of each, as in S/4HANA: <b>Win</b> (must get it all), <b>Gain</b> (keeps, gets more if stock allows), <b>Redistribute</b> (shares fairly), <b>Fill</b> (keeps at most what it has), <b>Lose</b> (gives all back).', 'Key accounts win, regional chains share, cash &amp; carry gives back'],
    ['Plans', 'A simulation of the rule on today\'s orders and stock: who gains, who gives back, by product.', 'RUN-1001: 21 lines change, +996 / -445 cases'],
], [36, 84, 50])
shot('plan', 'A plan: lines changing, cases gained and given back, by product; each line explains the rule that moved it.')
H2('How to make and apply a plan')
steps([
    'Short stock → Plans: choose the BOP variant, optionally plants and products, tap <b>Show me the plan</b>. Nothing changes in SAP yet.',
    'Read the plan: "Only lines that change" is on; each line shows old → new quantity and why (group, rank, score).',
    'Write why (e.g. "Diwali key-account priority") and tap <b>Send for approval</b>, or <b>Discard</b>.',
    'The approver gets a to-do on Home, opens the plan and approves or sends it back with a note.',
    'The order desk taps <b>Send to SAP</b>. Before writing, the app checks that SAP has not changed since the plan was made; if it has, it asks for a fresh plan.',
])
box('Plans can never give out more than the stock, never take from goods already picked, and a fairness cap stops one customer losing too much. Approvals expire after 8 hours.', 'Safe by design')

# ------------------------------------------------------------------ 6 dispatch
story.append(PageBreak())
H1('6. Dispatch')
H2('Ready to ship - deliveries in bulk')
P('<b>What for:</b> create all deliveries for the day in one go - one delivery per DC and plant.')
shot('dispatch', 'Ready to ship: one card per DC and plant - DC, customer and plant shown as Name (code) - with value, due date and DC appointment slot.')
steps([
    'Tick the deliveries to make (or <b>Select all</b>). <b>Show lines</b> lists the products and orders inside.',
    'Tap <b>Check batches</b> to see, before anything is saved, which batches the stock pick rules choose for each line - and which lines would be held.',
    'Tap <b>Create deliveries</b>. Progress is shown; you can close it and keep working. Each result shows the delivery number or SAP\'s message in plain words.',
])
H2('Goods issue')
P('Tick the deliveries that have left the plant and tap <b>Post goods issue</b>. Batch and expiry of each item are shown for a last check.')
H2('ASN & appointments')
steps([
    'For every dispatched delivery without an ASN tap <b>Make ASN</b>: DC slot (date and time), vehicle number, transporter and LR / docket number.',
    'Move the ASN along: <b>Mark as sent</b> → <b>Retailer confirmed</b> → <b>Goods received (GRN)</b>.',
    'At GRN enter the GRN number, date and cases short. The app compares the shortage with that retailer\'s tolerance: within tolerance it is written off; above it a <b>shortage dispute</b> opens in Money → Claims with the ASN, LR and GRN already ticked as proof, and a date to chase by.',
])

# ------------------------------------------------------------------ 7 stock pick rules
story.append(PageBreak())
H1('7. Stock pick rules - which batch goes to whom')
P('<b>What for:</b> Modern Trade DCs refuse stock with too little shelf life left, a different MRP, or a batch older than the last one they received. These rules make the app choose the right batches and send them to SAP with the delivery, so SAP never picks a near-expiry batch on its own.')
shot('rules', 'Stock pick rules, checked from the top: the first rule that fits the order line is used. Conditions read in plain words, e.g. "Customer group is one of MT Key Account (Z1)".')
H2('How a rule is built (all from drop-downs)')
table([
    ['Part', 'What you choose', 'Examples'],
    ['1. Applies to', 'Which order lines: any order field with a condition. Several groups = OR; conditions inside a group = AND. Empty = every order.', 'Customer group is one of Z1; Channel is 30; Customer is 300060'],
    ['2. A batch can be picked only if', 'Batch conditions: remaining shelf life (%) or (days), batch age, expiry date, manufacturing date, MRP, stock status, storage location, manufacturing plant, quantity.', 'Remaining shelf life at least 75%; status Unrestricted; storage location not FG02'],
    ['India options', 'Batch MRP must equal the MRP on the PO; never send a batch older than the last one this customer received.', 'Legal Metrology MRP checks at GRN; freshness reversal'],
    ['3. Which batch first', 'Earliest expiry first (FEFO), oldest made first (FIFO), latest expiry first, or your own order of fields.', 'FEFO for most; latest expiry first for eCommerce'],
    ['4. Splitting', 'Most batches per order line, least quantity from one batch, whole cases only; ship what qualifies or hold the line.', 'Up to 2 batches, hold if not enough'],
    ['Validity', 'Valid from / to dates; rule on / off; "Checked in order" number (1 = first).', 'A festive-season rule for November only'],
], [32, 80, 58])
H2('How to set or change a rule')
steps([
    'Dispatch → Stock pick rules → <b>New stock pick rule</b> (or tap a rule to change it). Approvers and admins only.',
    'Give it a clear name, e.g. "Key accounts: 75% shelf life".',
    'Fill parts 1 to 4. Every field and value comes from a drop-down filled from SAP, with SAP\'s own names.',
    '<b>Try it</b>: pick any order line that is ready to ship and tap Try. You see which batches would be picked, how much from each, and every skipped batch with the reason.',
    'Save. The rule is used from the next delivery on.',
])
box('Shelf life is judged on the <b>expected arrival date</b> at the DC (today + the retailer\'s transit days, set in the scorecard targets), not today - because the DC checks at GRN. SAP checks the same minimum again when it creates the delivery.', 'Important')
P('If no rule fits an order line, the safe default is used: unrestricted stock only, never expired, earliest expiry first.', 'small')

# ------------------------------------------------------------------ 8 money
story.append(PageBreak())
H1('8. Money')
H2('To invoice')
P('<b>What for:</b> bill everything that has left the plant, in bulk. Tick the dispatched deliveries and tap <b>Create invoices</b>. The latest invoices show the e-invoice (IRN) mark.')
H2('Match payments')
P('<b>What for:</b> apply retailer payments to the right invoices quickly and safely.')
shot('payments', 'Match payments: each bank credit with its match score, band and status; filters for sure matches, waiting for approval, over time and posted.')
steps([
    'Download the bank statement (Excel / CSV) and tap <b>Upload statement</b>.',
    'Every credit is matched to open invoices and scored out of 100: invoice reference 35, payer 20, amount 25, UTR / remittance advice 15, timing 5.',
    '<b>Sure match</b> (90+), <b>Check and approve</b> (70-89), <b>Needs investigation</b> (below 70). Possible duplicates are blocked.',
    'Open a payment, read the suggested invoices and the difference (paid less / more), then <b>Propose this match</b>.',
    'A second finance person approves (or sends back with a note). After posting in SAP, enter the clearing document number and tap <b>Posted</b>.',
])
H2('Due from customers')
P('Open and overdue amount per customer, oldest due date, and a bar showing how much is overdue. Search by customer.')
H2('Claims & deductions')
P('<b>What for:</b> record every retailer deduction - scheme, rate difference, shortage, damage / expiry, listing fees, <b>fill-rate / OTIF penalty</b>, <b>QC reject</b> - and decide it on evidence.')
steps([
    'Tap <b>Record a claim</b>: reason, customer, amount, the retailer\'s debit note reference, optionally the retailer PO and our invoice numbers.',
    'Tick the evidence as it arrives (each reason has its own checklist).',
    'Accept (full or part amount) or reject, with a note. Accepting needs all evidence ticked.',
])
box('A penalty on a PO that we delivered on time and in full is marked <b>Can be contested</b>, with the goods-issue date as proof. Shortage disputes opened from a GRN show <b>From GRN</b> and the chase-by date.', 'Recover money')

# ------------------------------------------------------------------ 9 scorecard
story.append(PageBreak())
H1('9. Retailer scorecard')
P('<b>What for:</b> see how each chain rates us - before they send penalties or delist us - and know what to fix.')
shot('scorecard', 'Retailer scorecard: overall fill rate, on time, in full and OTIF, the reasons orders missed, and each chain (name and SAP code) against its target.')
table([
    ['Measure', 'How it is worked out'],
    ['Fill rate', 'Cases delivered ÷ cases ordered'],
    ['On time', 'Orders whose last goods issue was on or before the requested delivery date'],
    ['In full', 'Orders delivered complete'],
    ['OTIF', 'Orders both on time and in full'],
    ['ASN before slot', 'ASNs sent before the DC appointment'],
    ['Short at GRN', 'Cases short at GRN ÷ cases sent'],
], [40, 130])
bullets([
    'Choose the last 7, 30 or 90 days. Orders count once they are due (3 days after the due date).',
    'Tap a chain to see each DC, ASN and GRN figures, and <b>What to fix</b> for each reason (short stock, dispatched late, not dispatched yet, credit block, delivery block).',
    '<b>Targets &amp; tolerances</b> (approvers): fill-rate and OTIF targets, GRN shortage tolerance %, transit days to the DC, days to chase disputes - for everyone or one retailer.',
])

# ------------------------------------------------------------------ 10 settings
story.append(PageBreak())
H1('10. People & settings (admins)')
shot('admin', 'People & settings: roles and scope, audit trail, system.')
bullets([
    '<b>People &amp; roles</b> - Add a person (email), tick what they can do (Order desk, Approver, Finance, Admin) and, if needed, limit them to sales organisations or plants. Changes apply at once.',
    '<b>Audit trail</b> - every change and every SAP job: who, when, what. <b>Check the audit trail is untouched</b> proves nothing was altered afterwards.',
    '<b>System</b> - where the data comes from (demo / SAP), how documents are created, and how busy SAP is right now.',
])

# ------------------------------------------------------------------ 11 faq
H1('11. Questions and answers')
table([
    ['Question', 'Answer'],
    ['SAP did not answer in time - was the document created?', 'The result says so. Check in SAP before trying again; even if you retry, SAP will not create a second document for the same request.'],
    ['Why was a delivery line held?', 'No batch met the stock pick rule (e.g. not enough shelf life). Use Check batches or Try it to see the reasons; change the rule only if the business agrees.'],
    ['A product in the PO is not recognised', 'The retailer\'s article code is not in SAP customer-material info (VD51) and the EAN does not match. Fix the line or ask master data to add the code.'],
    ['I cannot approve my own plan / match', 'Correct - a different person must approve (four-eyes).'],
    ['Someone cannot see a plant', 'Their scope in People &amp; settings does not include it.'],
    ['Pink "Demo data" band', 'SAP is not connected yet; documents are created in the demo only.'],
], [60, 110])

H1('12. Words used in the app')
table([
    ['Word', 'Meaning'],
    ['ASN', 'Advance shipping notice - tells the DC what is coming, for the appointment'],
    ['GRN', 'Goods received note - the DC\'s receipt; shortages are counted here'],
    ['DC', 'Distribution centre of the retailer (the ship-to)'],
    ['FEFO / FIFO', 'First expiry first out / first in first out'],
    ['OTIF', 'On time in full'],
    ['Fill rate', 'Share of ordered cases delivered'],
    ['BOP segment / variant / plan', 'Group of order lines / order of segments with a strategy each (Win, Gain, Redistribute, Fill, Lose) / simulation of the variant (BOP run)'],
    ['Four-eyes', 'A second person must approve'],
    ['IRN', 'Invoice reference number of the GST e-invoice'],
], [45, 125])

H1('13. Going live with SAP (for the project team)')
P('The app runs on demo data until these are done (full detail in sap/README.md of the app):')
steps([
    'ABAP: create the SAP objects (table ZMT_DOC_IDEMP, classes ZCL_MT_O2C_DOC and ZCL_MT_O2C_AMDP, CDS views and table functions).',
    'SEGW: create and register OData service ZMT_O2C_SRV; give the gateway user roles for the MT sales orgs and plants only.',
    'Azure SAP gateway: add the route for ZMT_O2C_SRV.',
    'Backend settings: MTCC_SOURCE=odata, gateway URL and user; keep MTCC_SAP_WRITES=off for testing, then switch it on after sign-off.',
    'Set the real stock pick rules and retailer targets; test one order → delivery → goods issue → invoice end to end.',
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
