-- GENERATED FILE — do not edit by hand.
-- Regenerate with: node scripts/generate-seed.mjs
-- Seeds every table with the content that ships in the repo.
-- Re-running resets seeded content and preserves blog visibility settings.

delete from public.site_content where key not in ('header.blog_menu_enabled', 'blog.redirect_home_when_hidden');
insert into public.site_content (key, value, section, label, sort_order) values
  ('header.brand_prefix', 'bau', 'header', 'Brand text before the mark', 1),
  ('header.brand_suffix', 'works', 'header', 'Brand text after the mark', 2),
  ('header.brand_image', '', 'header', 'Logo image', 3),
  ('header.cta_label', 'Get in touch', 'header', 'Header button text', 4),
  ('header.cta_href', '#contact', 'header', 'Header button link', 5),
  ('hero.eyebrow', '→ HubSpot CMS & WordPress Developer', 'hero', 'Small line above the big title', 6),
  ('hero.title_first', 'Joshua', 'hero', 'Headline first line', 7),
  ('hero.title_second', 'Bautista', 'hero', 'Headline second line', 8),
  ('hero.intro', 'I build and maintain HubSpot CMS and WordPress sites — HubL modules, HubDB-driven content, and clean, responsive front-end work.', 'hero', 'Paragraph under the title', 9),
  ('hero.cta_primary_label', 'View projects', 'hero', 'Primary button text', 10),
  ('hero.cta_primary_href', '#projects', 'hero', 'Primary button link', 11),
  ('hero.cta_secondary_label', 'Get in touch', 'hero', 'Secondary button text', 12),
  ('hero.cta_secondary_href', '#contact', 'hero', 'Secondary button link', 13),
  ('hero.terminal_content', 'joshua@bauworks ~ %
$ whoami
Joshua Bautista — HubSpot CMS & WordPress Developer

$ stack --list
hubspot · hubl · hubdb · wordpress · php · javascript

$ status > available for work', 'hero', 'Terminal window content', 14),
  ('about.heading', 'About me', 'about', 'Homepage heading', 15),
  ('about.intro', 'I''m a web developer specializing in HubSpot CMS and WordPress. I build and maintain sites for Maya''s business units — working with HubL modules, HubDB schema design, and editor-friendly page templates that let content teams manage their own pages without touching code.

I''m strongest on the CMS and front-end side (HTML, CSS, JavaScript), and I''m actively expanding into React, Next.js, and TypeScript through personal projects — including this portfolio, which I built with Next.js and Tailwind. I also work with AI assistants like Claude and ChatGPT day to day, using them to plan features, debug, and speed up development while I review and own the final code. I care about clean, maintainable code and building things that are genuinely easy to use.', 'about', 'Intro text — leave a blank line between paragraphs', 16),
  ('about.page_heading', 'Hello! I''m Joshua', 'about', 'About page heading', 17),
  ('about.page_intro', '', 'about', 'About page biography (optional)', 18),
  ('about.page_image', '/assets/wall.jpg', 'about', 'About page image', 19),
  ('about.page_image_alt', 'About Joshua', 'about', 'About page image description', 20),
  ('about.core_skills_label', 'Core Stack | day-to-day, production work', 'about', 'Core skills heading and note', 21),
  ('about.working_knowledge_label', 'Working Knowledge | built real projects with these — including this site', 'about', 'Working knowledge heading and note', 22),
  ('projects.heading', 'Selected work', 'work', 'Projects section heading', 23),
  ('work.empty', 'No projects have been published yet.', 'work', 'Empty projects message', 24),
  ('work.featured_project', 'https://www.maya.ph/deals', 'work', 'Featured project', 25),
  ('work.featured_label', 'Case study', 'work', 'Featured project label', 26),
  ('work.featured_intro', '', 'work', 'Featured project introduction (optional)', 27),
  ('work.maya_outcome', 'I built a way for Maya’s content team to publish promotions on their own, from the searchable deals listing to each individual offer.', 'work', 'Maya case study introduction', 28),
  ('work.featured_details', 'Implementation details', 'work', 'Featured project details button', 29),
  ('work.featured_cta', '', 'work', 'Featured project link text (optional)', 30),
  ('work.preview_label', 'Maya Deals page previews', 'preview', 'Preview group label', 31),
  ('work.preview_error', 'The preview couldn’t play. Press the play button to retry.', 'preview', 'Playback error message', 32),
  ('work.listing_label', 'Deals listing', 'preview', 'Listing tab label', 33),
  ('work.listing_alt', 'Maya’s deals listing with search, category filters and promotion cards.', 'preview', 'Listing preview description', 34),
  ('work.detail_label', 'Deal detail', 'preview', 'Detail tab label', 35),
  ('work.detail_alt', 'A Maya Personal Loan offer with its expiry date, highlights and eligibility.', 'preview', 'Detail preview description', 36),
  ('work.listing_desktop_poster', '/work/maya-deals/listing-desktop-poster.webp', 'preview', 'Listing desktop poster', 37),
  ('work.listing_mobile_poster', '/work/maya-deals/listing-mobile-poster.webp', 'preview', 'Listing mobile poster', 38),
  ('work.detail_desktop_poster', '/work/maya-deals/detail-desktop-poster.webp', 'preview', 'Detail desktop poster', 39),
  ('work.detail_mobile_poster', '/work/maya-deals/detail-mobile-poster.webp', 'preview', 'Detail mobile poster', 40),
  ('work.listing_desktop_video', '/work/maya-deals/listing-desktop.mp4', 'preview', 'Listing desktop video URL', 41),
  ('work.listing_mobile_video', '/work/maya-deals/listing-mobile.mp4', 'preview', 'Listing mobile video URL', 42),
  ('work.detail_desktop_video', '/work/maya-deals/detail-desktop.mp4', 'preview', 'Detail desktop video URL', 43),
  ('work.detail_mobile_video', '/work/maya-deals/detail-mobile.mp4', 'preview', 'Detail mobile video URL', 44),
  ('contact.heading_prefix', 'Let''s Work', 'contact', 'Heading first part', 45),
  ('contact.heading_accent', 'Together', 'contact', 'Highlighted heading text', 46),
  ('contact.intro', 'Have a project in mind? Send a message here.', 'contact', 'Introduction', 47),
  ('contact.label_name', 'Name', 'contact', 'Name field label', 48),
  ('contact.label_email', 'Email', 'contact', 'Email field label', 49),
  ('contact.label_message', 'Message', 'contact', 'Message field label', 50),
  ('contact.submit_label', 'Send message', 'contact', 'Send button text', 51),
  ('contact.sending_label', 'Sending…', 'contact', 'Sending text', 52),
  ('contact.success_title', 'Thanks! Your message is on its way.', 'contact', 'Confirmation heading', 53),
  ('contact.success_body', 'I''ll get back to you as soon as I can.', 'contact', 'Confirmation message', 54),
  ('contact.error_message', 'Something went wrong. Please try again.', 'contact', 'Error message', 55),
  ('footer.copyright', 'Joshua Bautista © 2026', 'footer', 'Copyright line', 56),
  ('footer.built_with', 'Built with Next.js & Tailwind CSS', 'footer', 'Credit line', 57),
  ('footer.back_to_top', 'Back to top', 'footer', 'Back to top link text', 58),
  ('blog.heading', 'Blog', 'blog', 'Blog page heading', 59),
  ('blog.intro', 'Notes on CMS development, front-end work, and lessons from my projects.', 'blog', 'Blog introduction', 60),
  ('blog.empty', 'No posts have been published yet.', 'blog', 'Empty blog message', 61),
  ('blog.unavailable', 'Posts are temporarily unavailable. Please check back soon.', 'blog', 'Blog unavailable message', 62),
  ('blog.post_unavailable', 'Post temporarily unavailable', 'blog', 'Post unavailable heading', 63),
  ('blog.all_posts', 'All posts', 'blog', 'Back to blog link text', 64),
  ('seo.title', 'Joshua Bautista | Web Developer', 'seo', 'Site title', 65),
  ('seo.description', 'HubSpot CMS and WordPress developer specializing in HubL modules, HubDB-driven content, and clean, responsive front-end work.', 'seo', 'Site description', 66),
  ('seo.site_name', 'Joshua Bautista', 'seo', 'Name shown after post titles', 67),
  ('seo.blog_title', 'Blog | Joshua Bautista', 'seo', 'Blog listing title', 68),
  ('seo.blog_description', 'Notes on CMS development and front-end work by Joshua Bautista.', 'seo', 'Blog listing description', 69),
  ('seo.favicon', '', 'seo', 'Site icon (optional)', 70);

delete from public.projects;
insert into public.projects (sort_order, title, description, tags, href, thumb, logo, contain) values
  (1, 'Maya Deals & Promos', 'I built a custom HubL module that reads deals from HubDB, filters them by category, and sorts them by expiry for the “Ending soon” view. Each offer uses a shared CMS detail template.', array['HubSpot','HubL','HubDB'], 'https://www.maya.ph/deals', '→ maya.ph/deals', '/Mayalogo.png', false),
  (2, 'Maya', 'I build reusable HubSpot modules and maintain HubDB content across Maya’s main site, Maya Center, and Maya Business.', array['HubSpot','HubDB','HubL'], 'https://www.maya.ph/', '→ maya.ph', '/Mayalogo.png', false),
  (3, 'Maya Bank', 'I deploy WordPress releases for Maya Bank, update customer-facing pages, and coordinate fixes across the site.', array['WordPress','PHP','HubDB'], 'https://www.mayabank.ph/', '→ mayabank.ph', '/Maya-Bank-logo.jpg', false),
  (4, 'Grab Website Content Updates', 'I publish and maintain pages and posts for Grab Philippines using its existing WordPress templates.', array['WordPress'], 'https://www.grab.com/ph/', '→ grab.com/ph', '/Grab-logo.png', false),
  (5, 'Portfolio Website', 'I built this portfolio with Next.js and connected it to Supabase so I can edit projects, skills, and site copy without redeploying.', array['Next.js','TypeScript','Tailwind CSS'], 'https://github.com/JBautista-Dev/My-Portfolio', '→ portfolio', '/logo-block-dark.png', true),
  (6, 'AI-Assisted Blog', 'I built a blog into this site where the OpenAI API researches and drafts posts with cited sources. I review and edit each draft in a custom admin editor, and Supabase cron publishes it on schedule. The writing is AI-generated; the publishing system is mine.', array['Next.js','OpenAI API','Supabase'], 'https://www.bauworks.space/blog', '→ bauworks.space/blog', '/logo-block-dark.png', true);

delete from public.skills;
insert into public.skills (name, category, sort_order) values
  ('HubSpot CMS', 'core', 1),
  ('HubDB', 'core', 2),
  ('HubL', 'core', 3),
  ('WordPress', 'core', 4),
  ('PHP', 'core', 5),
  ('HTML', 'core', 6),
  ('CSS', 'core', 7),
  ('JavaScript', 'core', 8),
  ('Git', 'core', 9),
  ('Tailwind CSS', 'working', 10),
  ('React', 'working', 11),
  ('Next.js', 'working', 12),
  ('TypeScript', 'working', 13),
  ('Claude', 'working', 14),
  ('ChatGPT', 'working', 15);

delete from public.marquee_items;
insert into public.marquee_items (label, sort_order) values
  ('HubSpot & WordPress Developer', 1),
  ('HubSpot CMS', 2),
  ('HubL', 3),
  ('HubDB', 4),
  ('WordPress', 5),
  ('PHP', 6),
  ('Clean Code', 7);

delete from public.nav_links;
insert into public.nav_links (label, href, sort_order) values
  ('Projects', '#projects', 1),
  ('About', '#about', 2),
  ('Contact', '#contact', 3);

delete from public.social_links;
insert into public.social_links (label, href, sort_order) values
  ('GitHub', 'https://github.com/JBautista-Dev', 1),
  ('LinkedIn', 'https://www.linkedin.com/in/joshua-bautista-8521aa278/', 2);
