// Called by game.e2e only. No production accounts, mocked results or API shortcuts.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const url = new URL(process.argv[2])
  assert.equal(url.hostname, '127.0.0.1')
  const browser = await chromium.launch({
    channel: 'msedge', headless: true, args: ['--enable-unsafe-swiftshader']
  })
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const button = name => page.getByRole('button', { name, exact: true })
    const name = page.locator('[name=name]')
    const password = page.locator('[name=password]')
    const notice = page.getByRole('alert')
    const workshop = page.locator('.workshop')
    const balance = () => page.locator('header span').innerText()
    const login = async value => {
      await name.fill('試験Ａ０７')
      await password.fill(value)
      await button('ログイン').click()
      await workshop.waitFor()
      await page.getByText(/重装 2 部位/).waitFor()
    }
    await page.goto(url.href)
    await button('新規登録').click()
    for (const [pilot, pass, expected] of [
      ['試験 A', 'Cloud-7831-Rain', '空白'],
      ['試験Ａ０７', '1234', '8文字'],
      ['試験Ａ０７', '123456789', '数字だけ'],
      ['試験Ａ０７', 'password123', 'よく使われる']
    ]) {
      await name.fill(pilot)
      await password.fill(pass)
      await button('登録して格納庫へ').click()
      await notice.filter({hasText: expected}).waitFor()
      await page.waitForFunction(() => {
        const rect = document.querySelector('[role=alert]')?.getBoundingClientRect()
        return rect && rect.top >= 0 && rect.bottom <= innerHeight
      })
    }
    console.log('PASS: specific validation messages visible on a short screen')
    await button('パスワードを自動生成して表示').click()
    const value = await password.inputValue()
    await button('隠す').click()
    await button('登録して格納庫へ').click()
    await workshop.waitFor()
    assert.match(await balance(), /試験A07\s+2,500 C/)
    await button('重装').nth(0).click()
    await button('重装').nth(2).click()
    await button('装備を保存').click()
    await button('保存済み').waitFor()
    if(process.env.HYDRA_CAPTURE){
      const dir=process.env.HYDRA_CAPTURE
      await page.setViewportSize({width:1920,height:1080})
      await page.locator('figcaption').filter({hasText:'ドラッグ'}).waitFor({timeout:60000})
      const canvas=page.locator('.workshop canvas')
      await canvas.hover()
      await page.waitForTimeout(800)
      await page.screenshot({path:dir+'/hangar.png'})
      await page.mouse.wheel(0,-360)
      await page.waitForTimeout(800)
      await page.screenshot({path:dir+'/inspection.png'})
      await page.setViewportSize({width:844,height:390})
    }
    await button('ログアウト').click()
    await login(value)
    console.log('PASS: registration, head + right arm, logout, full-width login')

    // The WebGL build runs the normal mission. Use close combat to keep
    // the frame count low on software renderers.
    await page.setViewportSize({width: 510, height: 396})
    await button('地上進入 出撃 →').click()
    const frame = page.frameLocator('iframe')
    await frame.locator('aside[hidden]').waitFor({state: 'attached', timeout: 90000})
    assert.match(await page.locator('iframe').getAttribute('src'), /kit=5$/)
    await frame.locator('canvas').click({ timeout: 45000 })
    await page.keyboard.press('F2')
    for (const key of ['Shift', 'w', 'v']) await page.keyboard.down(key)
    console.log('Unity loaded. Approaching the target with boost and blade.')
    if(process.env.HYDRA_CAPTURE){
      // The loader resolves before Unity finishes its splash screen.
      await page.waitForTimeout(3900)
      await page.screenshot({path:process.env.HYDRA_CAPTURE+'/battle.png'})
    }
    await button('格納庫へ戻る').waitFor({timeout: 400000})
    for (const key of ['v', 'w', 'Shift']) await page.keyboard.up(key)
    assert.equal(await page.locator('h1').innerText(), '討伐成功')
    assert.match(await page.locator('h2').innerText(), /\+800 C/)
    console.log('PASS: Unity mission won and +800 C credited')
    await button('格納庫へ戻る').click()
    await workshop.waitFor()
    await page.reload()
    await workshop.waitFor()
    await button('ログアウト').click()
    await login(value)
    assert.match(await balance(), /3,300 C/)
    assert.deepEqual(errors, [])
    console.log('PASS: return, reload, login, equipment and 3,300 C restored')
  } finally {
    await browser.close()
  }
}

run().catch(error => {console.error(error); process.exitCode = 1})
