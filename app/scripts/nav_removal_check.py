def leftover_nav(nav_items, removed):
    return [f"{i}: removed page still in nav" for i in nav_items if i in set(removed)]
