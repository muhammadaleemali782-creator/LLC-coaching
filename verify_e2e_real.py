import atexit
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
from playwright.sync_api import sync_playwright

ROOT = r"C:\Users\suppo\.gemini\antigravity\scratch\lcc-coaching"
FRONTEND_DIR = os.path.join(ROOT, "frontend")
STORE_PATH = os.path.join(ROOT, "backend", "src", "data", "store.json")
STORE_BACKUP = STORE_PATH + ".e2e_bak"

API_PORT = 5055
API_BASE = f"http://127.0.0.1:{API_PORT}/api"
WEB_PORT = 4175
WEB_BASE = f"http://127.0.0.1:{WEB_PORT}"

procs = []


def attach_api_proxy(ctx):
    def handle_route(route):
        url = route.request.url.replace("http://127.0.0.1:5000/api", API_BASE)
        try:
            resp = ctx.request.fetch(
                url,
                method=route.request.method,
                headers={k: v for k, v in route.request.headers.items() if k.lower() not in ("host", "content-length")},
                data=route.request.post_data_buffer or route.request.post_data,
            )
            route.fulfill(
                status=resp.status,
                headers=resp.headers,
                body=resp.body(),
            )
        except Exception as exc:
            route.abort()
    ctx.route("http://127.0.0.1:5000/api/**", handle_route)


def cleanup():
    for p in procs:
        try:
            if os.name == "nt":
                subprocess.run(["taskkill", "/T", "/F", "/PID", str(p.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            else:
                p.terminate()
                p.wait(timeout=5)
        except Exception:
            try:
                p.kill()
            except Exception:
                pass
    if os.path.exists(STORE_BACKUP):
        shutil.copy2(STORE_BACKUP, STORE_PATH)
        os.remove(STORE_BACKUP)


atexit.register(cleanup)


def http_json(method, url, body=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", errors="ignore")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"raw": raw}


def wait_for_url(url, timeout=20):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as r:
                if r.status < 500:
                    return True
        except Exception:
            time.sleep(0.4)
    raise RuntimeError(f"Timed out waiting for {url}")


def start_servers():
    if os.path.exists(STORE_PATH):
        shutil.copy2(STORE_PATH, STORE_BACKUP)

    env = os.environ.copy()
    env["PORT"] = str(API_PORT)
    p = subprocess.Popen(
        ["node", "backend/server.js"],
        cwd=ROOT,
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    procs.append(p)
    wait_for_url(f"{API_BASE}/health", timeout=20)

    preview = subprocess.Popen(
        ["npx.cmd", "vite", "preview", "--port", str(WEB_PORT), "--strictPort", "--host", "127.0.0.1"],
        cwd=FRONTEND_DIR,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    procs.append(preview)
    wait_for_url(WEB_BASE, timeout=20)


def check_suite_api():
    print("\n=== SUITE 1: Backend API & Security Checks ===")
    code, health = http_json("GET", f"{API_BASE}/health")
    assert code == 200 and health.get("status") == "OK", f"Health failed: {code} {health}"

    for ep in ["/courses", "/notices", "/media/pdfs", "/media/videos", "/settings"]:
        c, payload = http_json("GET", f"{API_BASE}{ep}")
        assert c == 200 and payload.get("success") is True, f"{ep} failed: {c}"
        text_dump = json.dumps(payload)
        assert "kJQP7kiw5Fk" not in text_dump, f"Despacito ID leaked in {ep}"
        assert "9876543210" not in text_dump, f"Demo phone 9876543210 leaked in {ep}"

    # Verify Instagram mutation routes require admin auth
    c_ig, _ = http_json("POST", f"{API_BASE}/instagram", {"title": "Unauth test"})
    assert c_ig == 401, f"Expected 401 on unauth POST /instagram, got {c_ig}"

    # Ensure a real student account exists for Suite 3 (register or verify login)
    c_reg, reg_res = http_json("POST", f"{API_BASE}/auth/register", {
        "name": "PW Test Student",
        "email": "pw.student@lcc.edu",
        "phone": "9123456780",
        "password": "Student@123",
        "targetClass": "Class 10"
    })
    assert c_reg in (200, 201, 400), f"Unexpected register status: {c_reg} {reg_res}"

    # Wrong password rejections
    c1, _ = http_json("POST", f"{API_BASE}/auth/login", {"email": "pw.student@lcc.edu", "password": "wrong_password"})
    assert c1 == 401, f"Expected 401 on wrong student password, got {c1}"
    c2, _ = http_json("POST", f"{API_BASE}/auth/admin-login", {"email": "admin@lcc.edu", "password": "wrong_password"})
    assert c2 == 401, f"Expected 401 on wrong admin password, got {c2}"
    c3, _ = http_json("GET", f"{API_BASE}/auth/users")
    assert c3 == 401, f"Expected 401 unauthenticated /auth/users, got {c3}"

    # Valid admin login & clean staff list check
    c4, adm = http_json("POST", f"{API_BASE}/auth/admin-login", {"email": "admin@lcc.edu", "password": "AmanLCC@2026!"})
    assert c4 == 200 and adm.get("token"), f"Admin login failed: {c4} {adm}"
    admin_token = adm["token"]

    c5, staff_res = http_json("GET", f"{API_BASE}/staff", token=admin_token)
    assert c5 == 200, f"Staff list failed: {c5}"
    staff_emails = [s.get("email") for s in staff_res.get("data", [])]
    for fake_mail in ["rajesh@lcc.edu", "ananya@lcc.edu", "amit@lcc.edu"]:
        assert fake_mail not in staff_emails, f"Deleted demo staff resurrected: {fake_mail}"

    # Cleanup registered test student cleanly at end of run via deleteUser route check
    if c_reg == 201 and reg_res.get("user", {}).get("id"):
        test_uid = reg_res["user"]["id"]
        atexit.register(lambda uid=test_uid, tok=admin_token: http_json("DELETE", f"{API_BASE}/auth/users/{uid}", token=tok))

    print("PASS: API health, auth guards, and clean payload verified.")
    return admin_token


def check_suite_desktop(playwright, admin_token):
    print("\n=== SUITE 2: Desktop Website (1440x900) ===")
    browser = playwright.chromium.launch()
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    attach_api_proxy(ctx)
    page = ctx.new_page()

    console_errors = []
    page_errors = []
    failed_local_reqs = []

    failed_external_reqs = []
    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda err: page_errors.append(str(err)))
    def on_desktop_res(res):
        if res.status >= 400:
            if "127.0.0.1" in res.url:
                failed_local_reqs.append(f"{res.status} {res.url}")
            else:
                failed_external_reqs.append(f"{res.status} {res.url}")
    page.on("response", on_desktop_res)

    page.goto(WEB_BASE, wait_until="networkidle")
    page.wait_for_timeout(1200)

    # Overflow, Fonts, Colors, Broken Images, Legacy Strings
    audit = page.evaluate("""() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 2;
        const bodyStyle = getComputedStyle(document.body);
        const h1 = document.querySelector('h1');
        const h1Style = h1 ? getComputedStyle(h1) : null;
        const brokenImgs = Array.from(document.images)
            .filter(img => img.complete && img.naturalWidth === 0 && !img.src.includes('unsplash'))
            .map(img => img.getAttribute('src'));
        const text = document.body.innerText || '';
        const hasGalleryAnchor = Boolean(document.getElementById('gallery-section'));
        const hasAboutAnchor = Boolean(document.getElementById('about-section'));
        return {
            overflow,
            fontFamily: bodyStyle.fontFamily,
            bg: bodyStyle.backgroundColor,
            h1Font: h1Style ? h1Style.fontFamily : '',
            brokenImgs,
            hasLakshya: text.toUpperCase().includes('LAKSHYA'),
            hasDemoPhone: text.includes('9876543210'),
            hasLccName: text.includes('Learning Coaching Center'),
            hasGalleryAnchor,
            hasAboutAnchor,
        };
    }""")

    assert not audit["overflow"], f"Horizontal overflow on desktop: {audit}"
    assert "Plus Jakarta Sans" in audit["fontFamily"] or "Inter" in audit["fontFamily"], f"Unexpected body font: {audit['fontFamily']}"
    assert len(audit["brokenImgs"]) == 0, f"Broken local images on desktop: {audit['brokenImgs']}"
    assert not audit["hasLakshya"], "Stale LAKSHYA name found on desktop!"
    assert not audit["hasDemoPhone"], "Demo phone 9876543210 found on desktop!"
    assert audit["hasLccName"], "Institute name missing!"
    assert audit["hasGalleryAnchor"] and audit["hasAboutAnchor"], f"Missing anchors: {audit}"

    # Test Navbar Navigation views
    for label, expect_text in [
        ("Courses", "Batches"),
        ("Study Vault", "Study"),
        ("Syllabus", "Syllabus"),
        ("Batches", "Batches"),
        ("Reviews", "Testimonials"),
        ("Gallery", "Gallery"),
        ("Notices", "Official Notice Board"),
        ("Admission", "Admission"),
        ("Contact", "Contact"),
    ]:
        page.locator("nav button", has_text=label).first.click()
        page.wait_for_timeout(300)
        body_txt = page.locator("main").inner_text()
        assert len(body_txt.strip()) > 50, f"Empty view for {label}"

    # Test Contact form real API persistence
    page.locator("nav button", has_text="Contact").first.click()
    page.wait_for_timeout(300)
    page.locator("#contact-section input[type='text']").first.fill("PW Contact Verify")
    page.locator("#contact-section input[type='tel']").first.fill("9123456789")
    page.locator("#contact-section textarea").first.fill("Playwright real backend inquiry test")
    page.locator("#contact-section button[type='submit']").first.click()
    page.wait_for_timeout(900)
    assert "Your message has been delivered" in page.locator("#contact-section").inner_text(), "Contact form confirmation not shown"

    c_inq, inqs = http_json("GET", f"{API_BASE}/inquiries", token=admin_token)
    assert c_inq == 200 and any(i.get("studentName") == "PW Contact Verify" for i in inqs.get("data", [])), "Contact form did NOT persist to backend!"

    # Test Hash routes directly
    page.goto(f"{WEB_BASE}/#courses", wait_until="networkidle")
    page.wait_for_timeout(400)
    assert page.locator("#courses-section").count() > 0, "Hash route #courses did not render CourseSection"

    page.goto(f"{WEB_BASE}/#staff-portal", wait_until="networkidle")
    page.wait_for_timeout(400)
    assert "Staff" in page.locator("main").inner_text(), "Hash route #staff-portal failed"

    page.goto(f"{WEB_BASE}/#admin-panel", wait_until="networkidle")
    page.wait_for_timeout(400)
    assert "Admin" in page.locator("body").inner_text(), "Hash route #admin-panel failed"

    assert len(page_errors) == 0, f"Desktop uncaught page errors: {page_errors}"
    assert len(failed_local_reqs) == 0, f"Desktop 404/500 local requests: {failed_local_reqs}"
    if failed_external_reqs:
        print(f"Notice external responses: {failed_external_reqs}")
    non_net_console = [e for e in console_errors if "Failed to load resource" not in e]
    assert len(non_net_console) == 0, f"Desktop JS console errors: {non_net_console}"
    assert len(failed_external_reqs) == 0, f"Desktop external failed URLs: {failed_external_reqs}"
    browser.close()
    print("PASS: Desktop website, routes, fonts, images, and contact API verified.")


def check_suite_student_mobile(playwright):
    print("\n=== SUITE 3: Mobile Student App (390x844, ?mode=student) ===")
    browser = playwright.chromium.launch()
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    attach_api_proxy(ctx)
    page = ctx.new_page()

    page_errors = []
    failed_local_reqs = []
    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on("response", lambda res: failed_local_reqs.append(f"{res.status} {res.url}") if res.status >= 400 and "127.0.0.1" in res.url else None)

    page.goto(f"{WEB_BASE}/?mode=student", wait_until="networkidle")
    page.wait_for_timeout(900)

    # StudentAuthModal opens on mobile unauthenticated; test wrong password first!
    email_input = page.locator("input[type='email']").first
    pass_input = page.locator("input[type='password']").first
    assert email_input.is_visible(), "Mobile StudentAuthModal did not auto-open"

    email_input.fill("pw.student@lcc.edu")
    pass_input.fill("WrongPassword123")
    page.locator("form button[type='submit']").first.click()
    page.wait_for_timeout(800)
    # Must STILL be unauthenticated!
    is_logged_in = page.evaluate("() => Boolean(localStorage.getItem('lcc_student_session'))")
    assert not is_logged_in, "SECURITY BUG: Wrong password logged in student!"
    assert any("401" in r and "/api/auth/login" in r for r in failed_local_reqs), "Expected real 401 rejection on wrong password"
    failed_local_reqs.clear()

    # Login with valid student credentials
    pass_input.fill("Student@123")
    page.locator("form button[type='submit']").first.click()
    page.wait_for_timeout(1200)
    is_logged_in = page.evaluate("() => Boolean(localStorage.getItem('lcc_student_session'))")
    assert is_logged_in, "Valid student login failed on mobile"

    # Check Spoken English batch filter inside All Batches sheet
    page.locator("#btn-open-all-batches").click()
    page.wait_for_timeout(400)
    spoken_btn = page.locator("button:visible", has_text="Spoken English").first
    spoken_btn.click()
    page.wait_for_timeout(300)
    assert "Spoken English" in page.locator("body").inner_text() and "No batches matching" not in page.locator("body").inner_text(), "Spoken English filter returned empty!"
    page.locator("#close-batches-sheet").click()
    page.wait_for_timeout(300)

    # Navigate to Student Dashboard via Mobile Bottom Navigation ('My Batches')
    page.locator("nav[aria-label='Mobile Bottom Navigation'] button").nth(1).click()
    page.wait_for_timeout(700)

    # Check Mobile Back-to-App bar appears on sub-view!
    assert page.locator("button", has_text="Back to App").count() > 0, "Mobile Back-to-App header missing on student-portal"

    # Open Mock Quizzes tab & run REAL end-to-end test!
    page.locator("button[data-tab='tests']").click()
    page.wait_for_timeout(400)
    tests_text = page.locator("body").inner_text()
    assert "Mathematics" in tests_text and "Spoken English" in tests_text, "Expanded 4 Mock Tests missing!"

    # Start Class 10 Science quiz
    page.locator("button", has_text="Start Test").first.click()
    page.wait_for_timeout(400)

    # Verify countdown timer is ticking!
    timer_el = page.locator("span", has_text="⏱").first
    assert timer_el.is_visible(), "Mock Test live countdown timer not rendered"
    t1 = timer_el.inner_text()
    page.wait_for_timeout(1200)
    t2 = timer_el.inner_text()
    assert t1 != t2, f"Countdown timer did not tick: {t1} -> {t2}"

    # Answer all 5 questions correctly (indices from initialData.ts: Q1->1, Q2->1, Q3->2, Q4->1, Q5->2)
    answers = [1, 1, 2, 1, 2]
    q_blocks = page.locator("div.p-5.rounded-2xl.bg-slate-50")
    assert q_blocks.count() == 5, f"Expected 5 questions in Science quiz, got {q_blocks.count()}"
    for idx, ans in enumerate(answers):
        q_blocks.nth(idx).locator("button").nth(ans).click()
    page.wait_for_timeout(200)

    page.locator("button", has_text="Submit Test").first.click()
    page.wait_for_timeout(700)
    result_text = page.locator("body").inner_text()
    assert "20 / 20 Marks (100%)" in result_text, f"Expected real score 20 / 20 Marks (100%), got:\n{result_text[:600]}"

    # Reload page and verify score persisted!
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(800)
    page.evaluate("() => window.__lcc_navigate && window.__lcc_navigate('student-portal')")
    page.wait_for_timeout(600)
    portal_text = page.locator("body").inner_text()
    assert "1 Test" in portal_text and "100%" in portal_text, "Quiz score did NOT persist after page reload!"

    # Verify Certificate brand name (NO LAKSHYA)
    page.locator("button[data-tab='certificate']").click()
    page.wait_for_timeout(300)
    assert "LAKSHYA" not in page.locator("body").inner_text().upper(), "LAKSHYA found in Certificate!"

    assert len(page_errors) == 0, f"Mobile student uncaught page errors: {page_errors}"
    assert len(failed_local_reqs) == 0, f"Mobile student 404/500 local requests: {failed_local_reqs}"
    browser.close()
    print("PASS: Mobile Student App, auth rejection, filters, timed Mock Quiz (20/20 persisted), & Certificate verified.")


def check_suite_staff_and_admin(playwright):
    print("\n=== SUITE 4 & 5: Standalone Staff App (?mode=staff) & Admin App (?mode=admin) ===")
    browser = playwright.chromium.launch()

    # Staff App
    staff_ctx = browser.new_context(viewport={"width": 390, "height": 844})
    attach_api_proxy(staff_ctx)
    sp = staff_ctx.new_page()
    s_errors = []
    sp.on("pageerror", lambda err: s_errors.append(str(err)))
    sp.goto(f"{WEB_BASE}/?mode=staff", wait_until="networkidle")
    sp.wait_for_timeout(700)
    stext = sp.locator("body").inner_text()
    assert "Faculty" in stext or "Staff" in stext, "Staff App login did not load"
    assert "Study Vault" not in stext and "Admissions Open" not in stext, "Student marketing leaked into Staff App!"

    # Wrong staff password must NOT log in
    sp.locator("input[type='email']").first.fill("fake@lcc.edu")
    sp.locator("input[type='password']").first.fill("wrongpass")
    sp.locator("form button[type='submit']").first.click()
    sp.wait_for_timeout(600)
    assert sp.evaluate("() => !localStorage.getItem('lcc_staff_session')"), "SECURITY BUG: Wrong staff password logged in!"
    assert len(s_errors) == 0, f"Staff App errors: {s_errors}"
    staff_ctx.close()

    # Admin App
    adm_ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    attach_api_proxy(adm_ctx)
    ap = adm_ctx.new_page()
    a_errors = []
    ap.on("pageerror", lambda err: a_errors.append(str(err)))
    ap.goto(f"{WEB_BASE}/?mode=admin", wait_until="networkidle")
    ap.wait_for_timeout(700)
    atext = ap.locator("body").inner_text()
    assert "Admin" in atext and "Study Vault" not in atext, "Standalone Admin Login failed or leaked student UI"

    # Admin login
    ap.locator("input[type='email']").first.fill("admin@lcc.edu")
    ap.locator("input[type='password']").first.fill("AmanLCC@2026!")
    ap.locator("form button[type='submit']").first.click()
    ap.wait_for_timeout(1200)
    panel_text = ap.locator("body").inner_text()
    assert "Overview" in panel_text or "Courses" in panel_text, "AdminPanel did not open after valid login"

    # Verify Mobile Preview uses relative ./index.html?mode=student
    if ap.locator("button", has_text="Mobile App Preview").count() > 0:
        ap.locator("button", has_text="Mobile App Preview").first.click()
        ap.wait_for_timeout(500)
        iframe_src = ap.locator("iframe").first.get_attribute("src")
        assert iframe_src == "./index.html?mode=student", f"Broken MobilePreview iframe src: {iframe_src}"

    assert len(a_errors) == 0, f"Admin App errors: {a_errors}"
    adm_ctx.close()
    browser.close()
    print("PASS: Standalone Staff App & Standalone Admin App verified cleanly.")


if __name__ == "__main__":
    start_servers()
    admin_token = check_suite_api()
    with sync_playwright() as p:
        check_suite_desktop(p, admin_token)
        check_suite_student_mobile(p)
        check_suite_staff_and_admin(p)
    print("\nALL E2E VERIFICATION SUITES PASSED!")
