export default eventHandler(async (event) => {
  return {
    user: event.context.user || null,
  }
})
