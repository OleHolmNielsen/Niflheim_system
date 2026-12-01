# Configuration file for the Sphinx documentation builder.
#
# For the full list of built-in configuration values, see the documentation:
# https://www.sphinx-doc.org/en/master/usage/configuration.html

# -- Project information -----------------------------------------------------
# https://www.sphinx-doc.org/en/master/usage/configuration.html#project-information
import sphinx_rtd_theme

project = 'Niflheim'
copyright = '2025, Ole Holm Nielsen'
author = 'Ole Holm Nielsen'

version = '24.07'
release = '24.07'

# -- General configuration ---------------------------------------------------
# https://www.sphinx-doc.org/en/master/usage/configuration.html#general-configuration

# extensions = []
extensions = [
    'sphinx_rtd_theme',
    'sphinx_copybutton',
]
    # 'sphinx.ext.autosectionlabel',

templates_path = ['_templates']
exclude_patterns = ['_build', 'Thumbs.db', '.DS_Store']

language = 'en'

# -- Options for HTML output -------------------------------------------------
# https://www.sphinx-doc.org/en/master/usage/configuration.html#options-for-html-output

# See https://sphinx-rtd-theme.readthedocs.io/en/stable/
html_theme = 'sphinx_rtd_theme'
# html_theme = 'classic'
html_static_path = ['_static']
html_css_files = ['custom.css']

# Most code blocks are shell commands
highlight_language = 'bash'

# Copy buttons on code blocks: omit the "$ " prompt, and then also the output
copybutton_prompt_text = '$ '
copybutton_line_continuation_character = '\\'

# Make the sections of all pages collapsible, except these pages:
not_collapsible_pages = ['index']

def add_collapse(app, pagename, templatename, context, doctree):
    # The search and index pages have no doctree
    if doctree is not None and pagename not in not_collapsible_pages:
        app.add_js_file('collapse.js')
        app.add_css_file('collapse.css')

def setup(app):
    app.connect('html-page-context', add_collapse)

