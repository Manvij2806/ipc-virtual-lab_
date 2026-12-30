### Procedure

Follow these steps in the Simulation tab.

1. **Choose a method:** Select Shared Memory, Message Queue or Pipe.
2. **Set the options:** Choose Wait (blocking) or Show error (non-blocking). For Message Queue and Pipe, choose a buffer size of 2, 4 or 6 (a pipe holds twice as many characters). For Shared Memory, tick or untick Use a lock (mutex).
3. **Add processes:** Use Add writer and Add reader. You can have up to 4 processes.
4. **Run Shared Memory:** For each writer, click Read, Add 1 and Save. Alternate between two writers with the lock off, then repeat with the lock on.
5. **Run Message Queue:** Click Send message and Receive message. Fill the queue to see what happens when it is full.
6. **Run Pipe:** Click Send 3 chars and Read up to 3. Observe the order of the characters.
7. **Observe process states:** Watch each process change between Ready, Running and Waiting.
8. **Check the results:** See the values or boxes under "See what is inside" and read the History table.
9. **Repeat:** Click Start again and try another method or setting.
10. **Compare:** Note how the three methods differ in data form, synchronization and buffering, then take the Posttest.
