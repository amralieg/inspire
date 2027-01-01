export async function runCells(cells, { open, screens, res, note }) {
  for (const [viewport, theme] of cells) {
    let ctx;
    try {
      ctx = await open(viewport, theme);
      await screens(ctx);
    } catch (e) {
      note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`);
      res.rows.push({ id: `cell_${viewport}_${theme}`, screen: 'cell', title: 'Matrix cell', viewport, theme, rag: 'FAIL', why: [`cell crashed: ${e.message.slice(0, 200)}`] });
      res.save();
    }
    await ctx?.context.close().catch(() => {});
  }
}
