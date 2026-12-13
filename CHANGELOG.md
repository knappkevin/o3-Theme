# Changelog

## [2.0.0] — Unreleased

O3-Theme 2.x is the Twig line (branch `b-2.0`) and requires O3-Shop 2.0. O3-Theme 1.x (Smarty) stays on `main` for O3-Shop 1.x and for 2.0 shops that keep a Smarty storefront. **Open item:** every released 1.x tag requires `o3-shop/shop-ce: ^1.2`, so Composer cannot install it next to O3-Shop 2.0 (pinning `o3-shop/o3-theme: ^1` fails to resolve); that needs an O3-Theme 1.x release whose `composer.json` also allows shop-ce 2.0, which is not released yet. Until then, a 2.0 shop that stays on Smarty keeps its theme checkout/package on the 1.x line manually. 2.0.0 also contains the 1.x changes up to 1.6.9, ported to Twig: those listed under [Unreleased] below (search suggest, password field fixes, PurgeCSS off by default), the EU legal-guarantee notice in the order confirmation mail (HTML and plain) and the space between net price and VAT label in the payment options.

### Changed
- **jQuery 3.7.1 (breaking for modules relying on jQuery 2.x APIs).** The opt-in jQuery loaded with the theme setting `activateJquery` is now jQuery 3.7.1 instead of the vendored 2.2.4, which had known XSS advisories (CVE-2015-9251, CVE-2019-11358, CVE-2020-11022, CVE-2020-11023). It is an npm dependency now, copied to `out/o3-theme/src/js/jquery.min.js` by the build, so `npm audit` covers it. The theme's own JS does not use jQuery; module scripts that use APIs removed in jQuery 3 (e.g. `.load()`/`.unload()`/`.error()` event shorthands, `.size()`, `.andSelf()`, `jQuery.fn.context`) must be updated — see the jQuery 3 upgrade guide (https://jquery.com/upgrade-guide/3.0/) and jQuery Migrate. (o3-shop/o3-shop#246)
- **Twig port.** All storefront templates (including e-mails) are now Twig (`tpl/**/*.html.twig`, `'templateEngine' => 'twig'` in `theme.php`); the Smarty `.tpl` files are removed. Requires shop-ce 2.x (`o3-shop/shop-ce: ^2.0`). Theme id, package name, assets (`out/o3-theme`) and block names are unchanged; the forced block changes are listed below. For the upgrade from 1.x and the rules for module/theme authors see `docs/twig.md` in shop-ce. Child themes of 2.x must be Twig themes as well.
- **Page layout via inheritance (forced block change).** Pages `{% extends "layout/page.html.twig" %}` and fill the new block `content` (inside `content_main`) instead of `[{capture append="oxidBlock_content"}]` + `[{include file="layout/page.tpl"}]`. `content` is the only block without a 1.x counterpart; its default still prints `oxidBlock_content`. Variables the layout reads (`blHideBreadcrumb`) are set at the page's top level. See the comment at the top of `tpl/layout/page.html.twig`.
- `layout/header.html.twig`: `dd_layout_page_header_icon_menu_languages` and `dd_layout_page_header_icon_menu_currencies` were defined twice in 1.x (top bar and off-canvas menu); Twig allows one definition per name, so the off-canvas menu renders them with `{{ block('…') }}`. An override of either block still applies to both places.
- `page/details/inc/tabs.html.twig`: a Twig block only gets a copy of the context, so the 1.x pattern (each `details_tabs_*` block appends to the `tabs`/`tabsContent` captures, `details_tabs_main` prints them) cannot work. Each tab block now prints its nav link when `tabPart == 'nav'` and its pane when `tabPart == 'content'`; the template renders every tab block twice (1.x order: first with `tabPart == 'nav'`, then, if that printed anything, with `tabPart == 'content'`) and passes the results to `details_tabs_main`. All output and side effects of a tab block (includes, widgets, `script()`) must therefore be gated by `tabPart`; one block yields at most one tab. The block definitions sit inside `{% if false %}` so they are not also rendered where they are defined; they stay overridable. `blFirstTab` is true for the first visible tab. A module adds a tab by overriding one of the empty tab blocks the same way. `details_tabs_pricealarm` now checks `bl_showPriceAlarm` itself (1.x wrapped the block in that check).
- `page/details/inc/productmain.html.twig`: `blCanBuy` is computed before the blocks instead of inside `details_productmain_variantselections` (same logic; a block cannot change the variable `details_productmain_tobasket` reads).
- Long descriptions (`details_tabs_longdescription`, category description on the list page) are printed from `getLongDesc()` instead of being evaluated in the template with `[{oxeval}]`. **Known behaviour difference from 1.x:** `Article::getLongDesc()`/`Category::getLongDesc()` always parse the text through Smarty (unless `deactivateSmartyForCmsContent`), while 1.x `[{oxeval}]` parsed it only with `bl_perfParseLongDescinSmarty` on (the default) or `force`; with that option off, Smarty tags in long descriptions were printed as text in 1.x and are executed in 2.x.
- `page/details/details.html.twig` and `page/privatesales/invite.html.twig` keep the 1.x `capture append` + include shape (details is also included as a partial by `widget/product/details`; invite prints the cookie-note widget before the page).
- `form/fieldset/user_shipping.html.twig`: `form_user_shipping_country` was defined three times in 1.x with different bodies (edit form of the selected address, form for a new address, form when the user has no address). Twig allows one definition per name, so it is defined once and rendered with `{{ block('form_user_shipping_country') }}` at the other two places; `sShippingCountryForm` names the variant (unset = edit, `'new'`, `'register'`). An override of the block applies to all three places, as in 1.x; check `sShippingCountryForm` to keep the variants apart.
- Checkout pages (`order`, `payment`): variables 1.x assigned inside one block and read in a sibling block (`currency`, `payment`) are set at the start of the page's `content` block, because a Twig block only gets a copy of the context.
- `page/checkout/inc/basketcontents_list.html.twig`: the unit name after the amount stepper is gone. 1.x printed `$basketitem->oxarticles__oxunitname->value`, which a basket item never has (always empty); in Twig the access would reach `BasketItem::__call` and throw.
- `page/account/forgotpwd`, `page/account/register`, `page/account/register_success`, `page/info/content_plain` and `page/privatesales/login` keep the 1.x `capture append` + include shape: they render in `layout/popup` (always, or at runtime for the private sales login), and `layout/popup` has no `content` block; adding one would be a new block.
- `widget/product/listitem_line` and `listitem_grid`: `removeFunction`, `owishid`, `recommid` and `toBasketFunction` fall back to the `oxwArticleBox` widget parameters. Every `oxwArticleBox` include (`widget/product/list`, `list_splide`, `page/review/review`) passes these four keys, `''` when unset, because for a missing key the getter falls back to the request parameter. `oDetailsProduct` (used by the anonymous wish-list link) is taken from the details page's product, which 1.x templates also saw through the scope leak. In 1.x the widget template saw them from the scope of the including list template, which a Twig widget does not; without the fallback the wish list, gift registry and listmania pages lost their remove buttons.
- `page/account/order`: the ordered article title is escaped. It is a T_RAW field (raw DB text) that 1.x printed unescaped. The persparam values stay `|raw`: the core request-escapes them before they are stored.
- `page/account/reviews`: `template_title` is set at the start of `content` instead of inside `account_reviewlist_header`, so the tracker after the list still gets it.
- E-mails, blocks defined twice in 1.x with different bodies: `email_html_order_cust_giftwrapping` (gift-wrapping costs in the totals, greeting card below the table), `email_html_order_owner_giftwrapping` (greeting card after the articles, gift-wrapping costs in the totals) and `email_plain_order_cust_paymentinfo` (payment method, bank details for prepayment). Twig allows one definition per name, so each is defined once at its first place and switches on `giftwrappingPart` (`costs`/`card`) or `paymentinfoPart` (`method`/`bank`); the second place renders it with `{{ block('…') }}`. An override still replaces both places, as in 1.x; `{{ parent() }}` gives the part of the place being rendered.
- Plain-text e-mails (`email/plain/**`) keep the 1.x text layout byte for byte. Twig drops the newline after every `{% … %}` and `{# … #}` tag. Smarty drops it after control tags too, but `[{block}]`/`[{/block}]` were transparent, so the newline after them stayed unless a control tag came right before. The plain templates therefore have an empty line after such block tags. Keep this in mind when overriding a plain-mail block.
- Plain `forgotpwd`, `register` and `invite` mails set `shop`, `oViewConf` and `user`/`userinfo` themselves. In 1.x they only had them because the HTML mail, rendered just before, had assigned them on the shared Smarty object. **Intended difference from 1.6.5:** plain `wishlist` and `suggest` read `userinfo`, which 1.x never set (the HTML mails name it `userInfo`), so their plain text had no sender, message or wish-list id; they now set `userinfo` and carry them like the HTML mails.
- Order e-mails: 1.x printed per-item discounts from `basketitem.aDiscounts`, which the core never sets (nothing was ever printed; in Twig the read throws, `Base::__call`), so it is removed. **Intended difference from 1.6.5:** the owner mail (HTML and plain) read the greeting card from `basket.oCard`, which the core never sets either, so the card and its message never reached the shop owner; it now uses `basket.getCard()`, and `iFooterColspan` is set before `<tbody>` (1.x set it only in `<tfoot>`) so the card row gets its colspan.
- **Intended difference from 1.6.5:** the plain `senddownloadlinks` mail no longer includes the HTML mail header (1.x put the whole HTML head, styles and logo table into the plain text). The shipping carrier is read from `oDelSet` (already set from `order.getDelSet()`) instead of `order.oDelSet`, a magic property Twig cannot reach.
- **Intended difference from 1.6.5:** `email/html/ordershipped`: the ordered article title is escaped (T_RAW field), like `page/account/order`.
- Order e-mails: the durability-guarantee check no longer tests `method_exists()` (the 2.x core always has the methods); the guarantor name is escaped once (1.x escaped it before `oxmultilang`, which Twig would escape again).
- Removed `tpl/custom/ajax_econda_recommendations` (unused in 1.x: nothing included it). It fetched econda recommendations from inside the template (`file_get_contents`, Smarty backticks), which has no Twig equivalent without econda support in the shop, so it is not ported.
- Build: the `gulp dev` template watcher (theme and modules) and the opt-in PurgeCSS `content` (theme only, as in 1.6.9) read `*.html.twig` instead of `*.tpl`. New `build/compile-twig.php` parses every template with the shop's Twig environment (run inside the shop container); `build/lint-twig.php` checks all of `tpl` by default.
- Escaping audit. **Intended differences from 1.6.5:** `widget/dynscript` (Google Analytics e-commerce, Trusted Stores) writes values into JS strings with `|e('js')` from the decoded text instead of HTML-escaped text (1.x broke the script on a `'` in a shop, article or category name), and the Trusted Stores item name escapes the T_RAW article title; `form/fieldset/state` JS strings use `|e('js')` (same string value); the RDFa `gr:description` attribute encodes `"` (1.x ended the attribute at the first quote of the long description). Translations with arguments are no longer marked safe as a whole: `COUPON_NOT_ACCEPTED`, `GIFT_REGISTRY_SENT_SUCCESSFULLY` and `ERROR_404` escape the lang text and insert the already-escaped argument; `WISHLIST_PRODUCTS`, `SHOP_SUGGEST_MESSAGE` and `SHOP_SUGGEST_BUY_FOR_ME` pass the decoded name and escape the result. Lang values with HTML (`DD_FOOTER_O3ShopLink`, `DD_ERR_404_CONTACT_TEXT`, `O3_NEWSLETTER_OPT_IN_DESCRIPTION`) stay `|raw`.

### Fixed
- Basket: pressing Enter in a quantity field no longer removes an article. Enter now submits the quantity update, and an article is only removed by activating that row's trash button (o3-shop/o3-shop#315).

## [Unreleased]

### Added
- Search suggest dropdown in the header search (`tpl/widget/header/search.tpl`, `build/js/widget/oxsearchsuggest.js`, `build/scss/widget/header/_search.scss`) — debounced JSON lookup against the `searchsuggest` controller, keyboard-navigable result list with thumbnail, title and price. Requires shop-ce with the `searchsuggest` endpoint (shop-ce#219); the form degrades to a plain search submit on older shops, when the suggest endpoint is disabled and without JavaScript.

### Changed
- The production build no longer runs PurgeCSS by default. O3-Theme is a base for child themes, modules and CMS content, which add classes at runtime that a static scan cannot see; purging silently dropped them from the committed `main.min.css` used by productive shops, while dev shops (unpurged `main.css`) looked fine. The committed `main.min.css` is now the full, unpurged build (~317 KB / ~47 KB gzip). PurgeCSS remains available as an opt-in (`npx gulp prod --purge` or `npm run build:purge`, plus the `PURGE=1` environment variable) with the existing safelist.

### Fixed
- Search suggest dropdown was unstyled in productive mode: the committed `out/o3-theme/src/css/main.min.css` was stale and did not contain the `.search-suggest-*` rules, so productive shops (which load `main.min.css`) rendered the dropdown as an unstyled inline block while dev/demo (which load the unpurged `main.css`) worked. The committed build now includes the rules.
- Remove overly narrow `pattern` from password fields in `forgotpwd_change_pwd.tpl` and `user_password.tpl`; the HTML5 pattern only allowed 7 special characters (`@$!%*?&`) while `validate.js` accepts 29, causing valid passwords to be rejected at submit and the confirm field to falsely show "passwords do not match" (#225)
- `forgotpwd_change_pwd.tpl` still referenced the lang ident `O3_FORM_VALIDATION_PASSWORD_LETTERS`, which was split into four separate idents (`..._UPPERCASE_LETTER`, `..._LOWERCASE_LETTER`, `..._NUMBER`, `..._SPECIAL_CHARACTER`) when the password strength meter was added, so resetting a password via the "Forgot password" email link rendered `Translation for O3_FORM_VALIDATION_PASSWORD_LETTERS not found!`. The template now includes the shared `form/fieldset/password_validation.tpl` fieldset, same as `user_password.tpl`, bringing the password reset page the live strength meter/requirement checklist instead of the stale static hint text.

---

## [1.6.0] — 2026-07-16

### Added
- EU guarantee labels (#219) — shop-global legal-guarantee notice (footer) and producer durability-guarantee label (product page, order page, order email). Requires shop-ce with #219 core (graceful no-op on older shops).

---

## [1.5.0] — 2026-06-19

### New Features / Overview
- 3xl-size, subcategory tiles, template fixes, CSS consolidation

### Changed
- `tpl/layout/header.tpl` — `blDisableNavBars` now hides search bar and burger icon in checkout steps after basket (user, payment, order); topinfo bar hidden in `is-minimal` mode to fix wrapping layout caused by `flex: 1 1 100%`
- `tpl/widget/footer/info.tpl` — Added Datenschutz (`oxsecurityinfo`) and Widerrufsrecht (`oxrightofwithdrawal`) CMS content links at top of footer information column; phone number display disabled
- `tpl/layout/base.tpl`
— Background image inline CSS and `has-bg-image` body class now gated on `!$smarty.get.plain` to prevent BG image rendering on plain-text pages; `[{block name="base_fonts"}]` block removed (was the `[{oxstyle include="css/custom.css"}]` call, no longer needed)
- `tpl/widget/locator/itemsperpage.tpl` — `getNrOfCatArticles()` result now assigned to a variable and null-checked before `|@count` to prevent rendering errors when the method returns null
- `tpl/widget/product/list_splide.tpl` — Reverted to `$products|@count` (Smarty modifier, safe for both arrays and objects); `->count()` caused fatal errors when `$products` is a plain array
- `tpl/widget/product/list.tpl` — Added `col-xxxl-fifth` CSS class to productbox div for 5-column layout at xxxl breakpoint
- `tpl/page/checkout/inc/steps.tpl` — Checkout step indicators (01/02/03) are now clickable links back to the respective step; inactive future steps remain non-interactive
- `tpl/page/list/list.tpl` — Subcategory tile grid mode: when `blShowSubcatTiles` is enabled, subcategories render as product-box-style tiles instead of pills; CMS content-category pills extracted to a separate block always shown above the grid
- `out/o3-theme/src/css/main.css` — All rules previously in `custom.css` (which was loaded as a separate HTTP request via `[{oxstyle include="css/custom.css"}]`) are now merged into `main.css` under a `/* ── custom overrides ── */` block at the end of the file. `custom.css` has been removed.
- `out/o3-theme/src/css/main.min.css` — Regenerated from updated `main.css`
- `theme.php` — Version bumped to 1.5; added `blShowSubcatTiles` (bool, default off) to the `display` settings group

### Added
- `tpl/widget/product/listitem_infogrid.tpl` — New shim template forwarding the `infogrid` display type to `listitem_grid.tpl`; previously absent from vendor, causing template-not-found errors

### CSS overrides added to main.css (v1.5)
- `:root { --accent-color }` default
- Header search button background, topinfo and mainnav margin/padding bleed
- `.start__manufacturer` background and padding
- Video container responsive embed helper
- `.details__variants` bottom margin
- `.component__tobasket[data-tooltip]` submit opacity
- `.component__productbox-title` height override
- `.splide__pagination__page` colors
- `.component__password-bar ~ .bg-light` background
- `.alert-info`, `.alert-warning` background and border
- `#cookieNoteClose` button reset styles
- `.component__tobasket-minus:disabled` and `.component__tobasket-plus:disabled` SVG stroke darkened to `#888888` for contrast

---

## [1.4.2] — upstream

See <https://github.com/o3-shop/o3-Theme/releases/tag/v1.4.2>
