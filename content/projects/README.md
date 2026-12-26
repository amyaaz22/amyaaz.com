# Adding a project

The easy way is the page at `/add/` on the site. To do it by hand:

1. Make a folder here. Its name can be anything, for example `my-new-map`.
2. Put one or two screenshots in it (PNG, JPG or WebP, any size, wide ones look best). If there are two, name them `1` and `2`: the first is the one shown.
3. Add a file called `info.txt`:

```
name: My New Map
kind: Map
year: 2027
order: 80
text: One short sentence about what it does.
detail: One more sentence, for main projects.
size: small
note: Sample data.
link: Open it | https://example.com
```

Only `name`, `kind` and `text` are needed.

- `order` decides where it comes in the run. Lower numbers come first. Leave it out and it goes last.
- `size: small` puts it on the wall of small work, six at most. Leave the line out and it gets a stop of its own, so keep that for the real ones.
- `hang: no` keeps it out of the run but still in the index. Run the best ones, list the rest.
- `link` is the words, then `|`, then the address.
- To take a project down, delete its folder.

The site resizes the pictures, builds its piece of the run and updates the index by itself. If something is missing, the build stops and says which file to fix.
Check that a screenshot shows no real names, phone numbers or client details before adding it.
