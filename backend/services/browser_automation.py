
import os
from playwright.async_api import async_playwright


async def inspect_application_page(url: str):
    """
    Opens an application page and inspects its form fields.
    Does not submit anything.
    """

    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)

        page = await browser.new_page()

        try:
            await page.goto(
                url,
                wait_until="domcontentloaded",
                timeout=30000
            )

            await page.wait_for_timeout(1500)

            fields = await page.locator(
                "input:not([type='hidden']), textarea, select"
            ).evaluate_all("""
                elements => elements.map((element, index) => ({
                    index: index,
                    tag: element.tagName.toLowerCase(),
                    type: element.type || null,
                    name: element.name || null,
                    placeholder: element.placeholder || null,
                    label: element.labels?.[0]?.innerText || null,
                    required: element.required,
                    accept: element.accept || null
                }))
            """)

            return {
                "success": True,
                "url": page.url,
                "title": await page.title(),
                "fields": fields,
                "review_required": True,
                "submitted": False
            }

        finally:
            await browser.close()


async def prepare_application(
    url: str,
    form_data: dict,
    resume_path: str = None
):
    """
    Fills supported form fields and attaches a resume.
    Always stops before submission.
    """

    if not url.startswith(("https://", "http://")):
        raise ValueError("Invalid application URL")

    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        page = await browser.new_page()

        try:
            await page.goto(
                url,
                wait_until="domcontentloaded",
                timeout=30000
            )

            filled_fields = []

            for field_name, value in form_data.items():
                locator = page.locator(
                    f'input[name="{field_name}"], '
                    f'textarea[name="{field_name}"]'
                ).first

                if await locator.count() > 0:
                    await locator.fill(str(value))
                    filled_fields.append(field_name)

            resume_attached = False

            if resume_path:
                if not os.path.isfile(resume_path):
                    raise FileNotFoundError("Resume file not found")

                upload = page.locator('input[type="file"]').first

                if await upload.count() > 0:
                    await upload.set_input_files(resume_path)
                    resume_attached = True

            return {
                "success": True,
                "url": page.url,
                "filled_fields": filled_fields,
                "resume_attached": resume_attached,
                "status": "READY_FOR_USER_REVIEW",
                "review_required": True,
                "submitted": False
            }

        finally:
            await browser.close()
