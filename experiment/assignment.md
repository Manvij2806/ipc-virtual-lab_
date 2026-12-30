### Assignment

Answer the following conceptual and practical questions based on your observations from the IPC Virtual Lab simulator:

1. **Performance vs. Safety Trade-off:** Explain why Shared Memory is faster than Message Passing for transferring large video frames between two local processes, and describe the extra responsibility placed on the programmer when using Shared Memory.
2. **Race Condition Analysis:** Using the simulator's Shared Memory module with synchronization **disabled**, perform a concurrent increment/update scenario with initial value `10`, Process `P1` adding `+5`, and Process `P2` adding `+3`. Record the unsynchronized final value versus the synchronized final value and explain precisely why the two results differ.
3. **Blocking vs. Non-blocking Design:** Consider a producer process generating sensor readings every 100 ms and a consumer writing them to disk through a bounded Message Queue of capacity `4`. Compare what happens to both processes under **Blocking** and **Non-blocking** modes when the disk temporarily stalls.
4. **Pipe Architecture in Unix/Linux:** Suppose two unrelated processes need two-way (full-duplex) communication using pipes. Explain why a single anonymous pipe cannot satisfy this requirement and propose a valid solution using named pipes (FIFOs) or a pair of pipes.
5. **Buffer Capacity Sizing:** In the simulator, test Pipe and Message Queue operations with buffer capacity set to `1`, `3`, and `6`. Discuss how increasing buffer capacity affects blocking frequency, memory consumption, and end-to-end communication latency.
