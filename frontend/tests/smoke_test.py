"""Optional browser smoke test with an intercepted API matching the supplied backend.
Run npm run build, then python tests/smoke_test.py. Static build files and API requests are intercepted.
Requires Python playwright and Chromium. No real database or secrets are used.
"""
import os, json, re, mimetypes
from datetime import datetime, timedelta, timezone
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

now = datetime.now(timezone.utc)
def stamp(delta):
    return (now + timedelta(days=delta)).isoformat()
admin = dict(_id="admin1", name="Alex Morgan", email="admin@example.com", role="admin", profileImageUrl=None)
member = dict(_id="member1", name="Jamie Lee", email="jamie@example.com", role="member", profileImageUrl=None)
second = dict(_id="member2", name="Taylor Kim", email="taylor@example.com", role="member", profileImageUrl=None)
users = [member, second]
titles = ["Prepare project specification", "Design dashboard", "Review API endpoints", "Set up deployment", "Document the workflow", "Build report module"]
tasks = [dict(_id=f"t{i}", title=title, description="Plan, implement and review the work with the team.", priority=["High","Medium","Low"][i%3], status=["Pending","In Progress","Completed"][i%3], createdAt=stamp(-10+i), dueDate=stamp(i-2), assignedTo=[member, second] if i%2 else [member], progress=[0,50,100][i%3], todoChecklist=[dict(_id=f"c{i}",text="Review requirements", completed=i%3>0),dict(_id=f"d{i}",text="Submit work",completed=i%3==2)],attachments=["https://example.com/guide"]) for i,title in enumerate(titles)]
account = admin
requests = []
def scoped():
    return tasks if account["role"] in ("admin","manager") else [t for t in tasks if any(u["_id"]==account["_id"] for u in t["assignedTo"])]
def summary(ts):
    return {s:sum(t["status"]==s for t in ts) for s in ["Pending","In Progress","Completed"]}
def sync(t):
    if t["todoChecklist"]:
        count=sum(c["completed"] for c in t["todoChecklist"])
        t["progress"]=round(count/len(t["todoChecklist"])*100)
        t["status"]="Completed" if count==len(t["todoChecklist"]) else "In Progress" if count else "Pending"
def route_api(route):
    global account
    req=route.request
    path=req.url.split(":5000")[-1].split("?")[0]
    method=req.method
    requests.append((method,path))
    cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"GET,POST,PUT,DELETE,OPTIONS"}
    if method=="OPTIONS": route.fulfill(status=204,headers=cors); return
    def send(data,status=200):
        route.fulfill(status=status,headers=cors,content_type="application/json",body=json.dumps(data))
    body=req.post_data_json if method in ["POST","PUT"] and req.post_data and "application/json" in req.headers.get("content-type","") else {}
    if path=="/api/auth/login":
        account=next((u for u in [admin,*users] if u["email"]==body["email"]),member)
        return send({"token":"test-token","user":account})
    if path=="/api/auth/register":
        account=dict(_id="new-member",name=body["name"],email=body["email"],role="member",profileImageUrl=None)
        return send({"token":"register-token","user":account},201)
    if path=="/api/auth/profile":
        if method=="PUT":
            account={**account,**{k:v for k,v in body.items() if k!="password"}}
            return send({"user":account})
        return send(account)
    if path=="/api/auth/upload-image": return send({"imageUrl":"http://localhost:5000/uploads/test.png"})
    if path in ("/api/tasks/dashboard","/api/tasks/user-dashboard"):
        ts=scoped()
        return send(dict(total=len(ts),byStatus=summary(ts),byPriority={p:sum(t["priority"]==p for t in ts) for p in ["Low","Medium","High"]},overdue=2,recentTasks=ts))
    if path=="/api/tasks":
        if method=="GET":
            ts=scoped()
            return send({"tasks":ts,"summary":{"All":len(ts),**summary(ts)}})
        task={"_id":"created-task","status":"Pending","progress":0,"createdAt":stamp(0),**body}
        task["assignedTo"]=[u for u in users if u["_id"] in body["assignedTo"]];sync(task);tasks.insert(0,task)
        return send({"task":task},201)
    if path.startswith("/api/tasks/"):
        id=path.split("/")[3]; t=next((t for t in tasks if t["_id"]==id),None)
        if t is None:return send({"message":"Task not found"},404)
        if method=="GET": return send(t)
        if method=="DELETE":tasks.remove(t);return send({"message":"Task deleted"})
        if path.endswith("/status"):
            t["status"]=body["status"]
            if t["status"]=="Completed":
                t["progress"]=100
                for c in t["todoChecklist"]: c["completed"]=True
        elif path.endswith("/todo"):
            t["todoChecklist"]=body["todoChecklist"];sync(t)
        else:
            t.update(body);t["assignedTo"]=[u for u in users if u["_id"] in body["assignedTo"]];sync(t)
        return send({"task":t})
    if path=="/api/users":
        return send([{**u,"pendingTasks":3,"inProgressTasks":2,"completedTasks":1} for u in users])
    if path.startswith("/api/reports/"):
        return route.fulfill(status=200,headers=cors,content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",body=b"mock excel test")
    if path.startswith("/api/users/") and path.endswith("/role") and method=="PUT":
        if account["role"]!="admin": return send({"message":"Denied"},403)
        target=next((u for u in users if u["_id"]==path.split("/")[3]),None)
        if target is None:return send({"message":"Not found"},404)
        target["role"]=body["role"]
        return send({"user":target})
    if path.startswith("/api/users/") and method=="DELETE":
        users[:]=[u for u in users if u["_id"]!=path.split("/")[-1]]
        return send({"message":"Member deleted"})
    return send({"message":"Unmocked endpoint "+path},404)

def route_frontend(route):
    base = Path(__file__).resolve().parents[1] / "dist"
    relative = route.request.url.split(":5173",1)[-1].split("?",1)[0].lstrip("/")
    path = base / relative
    if not relative or not path.is_file():
        path = base / "index.html"
    route.fulfill(status=200, content_type=mimetypes.guess_type(path)[0] or "application/octet-stream", body=path.read_bytes())

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,args=["--no-sandbox","--disable-dev-shm-usage"])
    page=browser.new_page(viewport={"width":1440,"height":1000},accept_downloads=True)
    page.route("http://127.0.0.1:5173/**",route_frontend)
    page.route("http://localhost:5000/**",route_api)
    page.route("https://fonts.googleapis.com/**",lambda r:r.abort())
    page.route("https://fonts.gstatic.com/**",lambda r:r.abort())
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto("http://127.0.0.1:5173/")
    expect(page.get_by_text("Welcome Back")).to_be_visible()
    page.get_by_placeholder("john@example.com").fill(admin["email"])
    page.get_by_placeholder("Enter your password").fill("password123")
    page.get_by_role("button",name="LOGIN",exact=True).click()
    expect(page.get_by_role("heading",name="Welcome back, Alex")).to_be_visible()
    expect(page.get_by_role("heading",name="Task distribution")).to_be_visible()
    expect(page.get_by_text(titles[0])).to_be_visible()
    screenshots=os.getenv("TEST_SCREENSHOTS")
    if screenshots:
        Path(screenshots).mkdir(parents=True,exist_ok=True)
        page.screenshot(path=f"{screenshots}/dashboard.png",full_page=True)
    page.get_by_role("link",name="Manage Tasks",exact=True).click()
    expect(page.get_by_role("heading",name="Manage tasks")).to_be_visible()
    expect(page.get_by_role("heading",name=titles[1])).to_be_visible()
    if screenshots: page.screenshot(path=f"{screenshots}/tasks.png",full_page=True)
    page.get_by_placeholder("Search tasks…").fill("API")
    expect(page.get_by_role("heading",name=titles[2])).to_be_visible()
    expect(page.get_by_role("heading",name=titles[1])).not_to_be_visible()
    page.get_by_placeholder("Search tasks…").fill("")
    page.get_by_role("checkbox",name="Select Design dashboard").check()
    with page.expect_response(lambda r: r.url.endswith("/api/tasks/t1/status") and r.request.method=="PUT"):
        page.get_by_role("button",name="Update status",exact=True).click()
    expect(page.get_by_role("heading",name="Design dashboard")).to_be_visible()
    assert next(t for t in tasks if t["title"]=="Design dashboard")["status"]=="Completed"
    page.get_by_role("link",name="New task").click()
    expect(page.get_by_role("heading",name="Task information")).to_be_visible()
    page.get_by_placeholder("e.g. Design the homepage").fill("Test task from UI")
    page.get_by_placeholder("Describe the task and expected results…").fill("Smoke test description")
    page.get_by_role("textbox",name="New checklist item").fill("First step")
    page.get_by_role("button",name="Add",exact=True).click()
    page.get_by_role("textbox",name="Attachment URL").fill("https://example.com/task")
    page.get_by_role("button",name="Add link").click()
    page.get_by_text("Jamie Lee",exact=True).click()
    if screenshots: page.screenshot(path=f"{screenshots}/create.png",full_page=True)
    page.get_by_role("button",name="Create task",exact=True).click()
    expect(page.get_by_role("heading",name="Test task from UI")).to_be_visible()
    expect(page.get_by_text("First step")).to_be_visible()
    page.get_by_role("checkbox",name="First step").click()
    expect(page.get_by_text("1 of 1 complete")).to_be_visible()
    page.get_by_role("link",name="Edit task").click()
    page.get_by_placeholder("e.g. Design the homepage").fill("Updated task")
    page.get_by_role("button",name="Save changes").click()
    expect(page.get_by_role("heading",name="Updated task")).to_be_visible()
    page.get_by_role("link",name="Calendar",exact=True).click()
    expect(page.get_by_role("heading",name="Calendar")).to_be_visible()
    if screenshots: page.screenshot(path=f"{screenshots}/calendar.png",full_page=True)
    page.get_by_role("link",name="Team Members",exact=True).click()
    expect(page.get_by_role("heading",name="Jamie Lee")).to_be_visible()
    page.get_by_role("button",name="Make manager: Taylor Kim").click()
    expect(page.get_by_role("dialog")).to_be_visible()
    page.get_by_role("button",name="Confirm role change").click()
    expect(page.get_by_role("button",name="Make member: Taylor Kim")).to_be_visible()
    assert second["role"]=="manager"
    page.get_by_role("link",name="Reports",exact=True).click()
    expect(page.get_by_role("heading",name="Task report")).to_be_visible()
    with page.expect_download() as download:
        page.get_by_role("button",name="Download report").first.click()
    assert download.value.suggested_filename == "tasks-report.xlsx"
    with page.expect_download() as download:
        page.get_by_role("button",name="Download report").last.click()
    assert download.value.suggested_filename == "users-report.xlsx"
    page.get_by_role("link",name="Settings",exact=True).click()
    expect(page.get_by_role("heading",name="Settings")).to_be_visible()
    page.get_by_role("button",name="Dark",exact=True).click()
    expect(page.locator(".workspace")).to_have_class(re.compile("theme-dark"))
    page.get_by_role("button",name="Light",exact=True).click()
    page.get_by_label("Full name").fill("Alex Updated")
    page.get_by_role("button",name="Save profile").click()
    expect(page.locator(".sidebar-profile strong")).to_have_text("Alex Updated")
    page.get_by_role("link",name="Notifications",exact=True).first.click()
    expect(page.get_by_role("heading",name="Notifications")).to_be_visible()
    page.goto("http://127.0.0.1:5173/admin/tasks/created-task")
    expect(page.get_by_role("heading",name="Updated task")).to_be_visible()
    page.get_by_role("button",name="Delete",exact=True).click()
    page.get_by_role("button",name="Delete task",exact=True).click()
    expect(page.get_by_role("heading",name="Manage tasks")).to_be_visible()
    page.get_by_role("button",name="Logout",exact=True).click()
    expect(page.get_by_text("Welcome Back")).to_be_visible()
    # Promoted account gets its own workspace and full task-management view.
    page.get_by_placeholder("john@example.com").fill(second["email"])
    page.get_by_placeholder("Enter your password").fill("password123")
    page.get_by_role("button",name="LOGIN",exact=True).click()
    expect(page.get_by_role("heading",name="Welcome back, Taylor")).to_be_visible()
    assert "/manager/dashboard" in page.url
    expect(page.locator(".sidebar-profile .role-pill")).to_have_text("Manager")
    page.goto("http://127.0.0.1:5173/admin/users")
    expect(page.get_by_role("heading",name="Welcome back, Taylor")).to_be_visible()
    assert "/manager/dashboard" in page.url
    page.get_by_role("link",name="Manage Tasks",exact=True).click()
    expect(page.get_by_role("heading",name=titles[0])).to_be_visible()
    page.get_by_role("link",name="New task").click()
    expect(page.get_by_role("heading",name="Create task")).to_be_visible()
    page.get_by_placeholder("e.g. Design the homepage").fill("Manager-created task")
    page.get_by_text("Jamie Lee",exact=True).click()
    page.get_by_role("button",name="Create task",exact=True).click()
    expect(page.get_by_role("heading",name="Manager-created task")).to_be_visible()
    assert "/manager/tasks/" in page.url
    expect(page.get_by_role("link",name="Edit task")).to_be_visible()
    expect(page.get_by_role("button",name="Delete",exact=True)).not_to_be_visible()
    page.get_by_role("link",name="Edit task").click()
    page.get_by_placeholder("e.g. Design the homepage").fill("Manager-updated task")
    page.get_by_role("button",name="Save changes").click()
    expect(page.get_by_role("heading",name="Manager-updated task")).to_be_visible()
    page.get_by_role("link",name="Team Members",exact=True).click()
    expect(page.get_by_role("heading",name="Jamie Lee")).to_be_visible()
    expect(page.get_by_role("button",name="Make manager: Jamie Lee")).not_to_be_visible()
    expect(page.get_by_role("button",name="Remove Jamie Lee")).not_to_be_visible()
    expect(page.get_by_role("button",name="Export Excel")).not_to_be_visible()
    if screenshots: page.screenshot(path=f"{screenshots}/manager-team.png",full_page=True)
    page.get_by_role("link",name="Reports",exact=True).click()
    expect(page.get_by_role("heading",name="Task report")).to_be_visible()
    expect(page.get_by_role("heading",name="Team workload report")).not_to_be_visible()
    page.get_by_role("link",name="Settings",exact=True).click()
    expect(page.get_by_label("Account role")).to_have_value("Manager")
    page.get_by_role("button",name="Logout",exact=True).click()
    expect(page.get_by_text("Welcome Back")).to_be_visible()
    # Admin can demote a manager without deleting the account.
    page.get_by_placeholder("john@example.com").fill(admin["email"])
    page.get_by_placeholder("Enter your password").fill("password123")
    page.get_by_role("button",name="LOGIN",exact=True).click()
    page.get_by_role("link",name="Team Members",exact=True).click()
    page.get_by_role("button",name="Make member: Taylor Kim").click()
    page.get_by_role("button",name="Confirm role change").click()
    expect(page.get_by_role("button",name="Make manager: Taylor Kim")).to_be_visible()
    assert second["role"]=="member"
    if screenshots: page.screenshot(path=f"{screenshots}/admin-team.png",full_page=True)
    page.get_by_role("button",name="Logout",exact=True).click()
    expect(page.get_by_text("Welcome Back")).to_be_visible()
    page.get_by_placeholder("john@example.com").fill(member["email"])
    page.get_by_placeholder("Enter your password").fill("password123")
    page.get_by_role("button",name="LOGIN",exact=True).click()
    expect(page.get_by_role("heading",name="Welcome back, Jamie")).to_be_visible()
    page.goto("http://127.0.0.1:5173/admin/users")
    expect(page.get_by_role("heading",name="Welcome back, Jamie")).to_be_visible()
    assert "/user/dashboard" in page.url
    page.get_by_role("link",name="My Tasks",exact=True).click()
    expect(page.get_by_role("heading",name="My tasks")).to_be_visible()
    expect(page.get_by_role("link",name="Create Task",exact=True)).not_to_be_visible()
    page.set_viewport_size({"width":390,"height":844})
    page.wait_for_timeout(300)
    expect(page.get_by_role("button",name="Open menu")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"),"Mobile overflow"
    if screenshots: page.screenshot(path=f"{screenshots}/mobile.png",full_page=True)
    page.get_by_role("button",name="Open menu").click()
    page.get_by_role("link",name="Settings",exact=True).click()
    expect(page.get_by_role("heading",name="Settings")).to_be_visible()
    # Test sign-up flow in a fresh browser page.
    page.close()
    reg=browser.new_page()
    reg.route("http://127.0.0.1:5173/**",route_frontend)
    reg.route("http://localhost:5000/**",route_api)
    reg.route("https://fonts.googleapis.com/**",lambda r:r.abort())
    reg.route("https://fonts.gstatic.com/**",lambda r:r.abort())
    reg.goto("http://127.0.0.1:5173/signup")
    reg.get_by_placeholder("John",exact=True).fill("New Tester")
    reg.get_by_placeholder("john@example.com").fill("new@example.com")
    reg.get_by_placeholder("Min 8 Characters").fill("password123")
    reg.get_by_role("button",name="SIGN UP",exact=True).click()
    expect(reg.get_by_role("heading",name="Welcome back, New")).to_be_visible()
    assert not errors, errors
    assert ("POST","/api/tasks") in requests and ("PUT","/api/tasks/created-task/todo") in requests and ("DELETE","/api/tasks/created-task") in requests
    print("PASS: admin, manager and member login, promotion/demotion, manager task creation/editing and restricted controls, role guards, registration, dashboard, search, create/edit/delete, checklist, calendar, members, reports, profile, theme, notifications and responsive navigation; no page errors.")
    browser.close()
