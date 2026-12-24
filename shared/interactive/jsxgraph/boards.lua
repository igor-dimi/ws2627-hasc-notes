-- A Quarto Div requests an instance. Only pages with a board need these assets.
local function add_assets()
  quarto.doc.add_html_dependency({
    name = "jsxgraph", version = "1.14.4",
    scripts = {"vendor/jsxgraphcore.js"},
    stylesheets = {"vendor/jsxgraph.css"},
    resources = {
      {name = "LICENSE.MIT", path = "vendor/LICENSE.MIT"},
      {name = "jsxgraphcore.js.LICENSE.txt", path = "vendor/jsxgraphcore.js.LICENSE.txt"}
    }
  })
  quarto.doc.add_html_dependency({
    name = "hasc-geometry", version = "1.0.0",
    scripts = {"mount.js", "residual.js"}, stylesheets = {"geometry.css"}
  })
end

local function number_in(value, low, high, key)
  local n = tonumber(value)
  assert(n and low <= n and n <= high, key .. " must be between " .. low .. " and " .. high)
  return string.format("%.15g", n)
end

-- Generate each distinct initial view once per Pandoc pass.
local snapshots = {}
local function snapshot(angle, choice, html)
  local fmt = html and "svg" or "pdf"
  local name = "hasc-residual-" .. angle .. "-" .. choice .. "." .. fmt
  if not snapshots[name] then
    local python = os.getenv("QUARTO_PYTHON")
    if not python or python == "" then python = "python" end
    local script = quarto.utils.resolve_path("residual.py")
    local bytes = pandoc.pipe(python, {script, fmt, angle, choice}, "")
    if html then
      -- A later PDF pass can clean the chapter's mediabag directory.
      snapshots[name] = "data:image/svg+xml;base64," .. quarto.base64.encode(bytes)
    else
      pandoc.mediabag.insert(name, "application/pdf", bytes)
      snapshots[name] = name
    end
  end
  return snapshots[name]
end

function Div(el)
  if not el.classes:includes("residual-geometry") then return end
  assert(#el.content == 0, "Keep .residual-geometry empty. Put any caption in an outer #fig-... Div.")
  local a = number_in(el.attributes["data-angle"] or "45", 0, 90, "data-angle")
  local t = el.attributes["data-theta"] or "1"
  if t ~= "rayleigh" then t = number_in(t, 1, 3, "data-theta") end
  local html = quarto.doc.is_format("html:js")
  if html then add_assets() end

  local alt = "Residual from theta x to Ax for diag(1,3) at " .. a .. " degrees. "
    .. (t == "rayleigh" and "Theta is the Rayleigh quotient and the residual is orthogonal to x."
        or "Theta equals " .. t .. ".")
  local img = pandoc.Image({pandoc.Str(alt)}, snapshot(a, t, html))
  img.attributes["fig-alt"] = alt
  if html then
    -- Reveal may promote a numbered image out of its surrounding Div.
    img.classes:insert("hasc-snapshot")
    img.attributes["data-hasc-board"] = "residual"
    img.attributes["data-angle"] = a
    img.attributes["data-theta"] = t
  end
  el.content = {pandoc.Plain({img})}
  return el
end
