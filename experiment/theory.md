### Theory

#### 1. Introduction to Processes
A **process** is a program in execution. Each process has its own isolated address space consisting of a text (code) section, data section, heap, and stack, along with a Process Control Block (PCB) maintained by the operating system. Because of memory protection, one process cannot directly access another process's private memory unless the operating system explicitly permits it.

During execution, a process transitions through states such as:
- **Ready:** Created and waiting to be scheduled to perform an operation.
- **Running:** Actively executing an IPC read, write, send, or receive operation.
- **Blocked:** Suspended until a required condition is satisfied (for example, buffer space becomes available, data arrives, or a mutex lock is released).
- **Completed:** Finished its assigned communication operation successfully.

![Process States Diagram](images/process-states.svg)

---

#### 2. Introduction to Inter-process Communication (IPC)
**Inter-process Communication (IPC)** is the set of mechanisms provided by an operating system that allows two or more independent or cooperating processes to exchange data and synchronize their execution.

Processes are categorized as:
- **Independent processes:** Cannot affect or be affected by other processes.
- **Cooperating processes:** Share data or exchange messages to accomplish a collective task.

---

#### 3. Need for IPC
IPC is essential in modern operating systems for:
- **Information sharing:** Multiple processes accessing common files, buffers, or configuration data.
- **Computation speedup:** Dividing a large problem into sub-tasks executed concurrently across multiple CPU cores.
- **Modularity:** Structuring complex systems (such as compilers, web servers, or microkernels) into cooperating smaller processes.
- **Convenience:** Letting a user run pipelines (e.g., `ls | grep txt`) where one process's output feeds another process's input.

---

#### 4. Shared Memory
In the **Shared Memory** model, the operating system establishes a common region of memory mapped into the address spaces of two or more processes. Once attached, processes communicate by directly reading from and writing to those shared memory locations—without involving the kernel on every transfer.

![Shared Memory Model](images/ipc-shared-memory.svg)

- **Key Characteristic:** Fastest IPC mechanism because data is not copied twice through kernel buffers.
- **Catch:** The operating system does **not** automatically synchronize concurrent accesses; developers must use mutexes, semaphores, or monitors to prevent race conditions.

---

#### 5. Message Passing (Message Queue)
In **Message Passing**, cooperating processes communicate without sharing memory. Instead, they invoke kernel-managed primitives such as `send(queue, message)` and `receive(queue)`. Messages are stored in a bounded **message queue** inside kernel space, typically retrieved in FIFO order.

![Message Passing Model](images/ipc-message-passing.svg)

- **Key Characteristic:** Structured, discrete message boundaries with built-in OS coordination.
- **Ideal For:** Exchanging smaller control messages, commands, or events between processes—including across distributed systems.

---

#### 6. Pipes
A **Pipe** provides a unidirectional **First-In, First-Out (FIFO)** communication channel linking a writer process (`fd[1]`) to a reader process (`fd[0]`). Data written to the write end is buffered inside the kernel and removed sequentially when read from the read end.

![Pipe IPC Model](images/ipc-pipe.svg)

- **Anonymous (Ordinary) Pipes:** Typically used between related processes (parent–child), such as shell pipelines (`cmd1 | cmd2`).
- **Named Pipes (FIFOs):** Have a filesystem entry so unrelated processes can communicate.

---

#### 7. Blocking and Non-blocking Communication
Communication calls differ in how they behave when the buffer is **full** or **empty**:

- **Blocking (Synchronous) Mode:**
  - A **sender/writer** attempting to insert into a **full** buffer transitions to the `Blocked` state until a receiver frees space.
  - A **receiver/reader** attempting to read from an **empty** buffer transitions to the `Blocked` state until a sender supplies data.
  - Once the condition clears, the blocked process automatically wakes up and resumes.
- **Non-blocking (Asynchronous) Mode:**
  - If an operation cannot complete immediately (buffer full on write/send, or empty on read/receive), the call returns immediately with a status/error notification (analogous to `EAGAIN` / `EWOULDBLOCK`).
  - The calling process does **not** block and can perform other work.

---

#### 8. Process Synchronization
**Process synchronization** coordinates cooperating processes so that access to shared resources occurs in a controlled, predictable order. A **critical section** is the code segment where a process reads or modifies shared memory. Ensuring **mutual exclusion** guarantees that at most one process executes inside the critical section at a time (e.g., via a mutex lock or binary semaphore).

---

#### 9. Race Conditions
A **race condition** arises when two or more processes access and modify shared memory concurrently without synchronization, causing the final result to depend on the unpredictable interleaving (order) of reads and writes.

**Classic Lost-Update Example (initial value = `10`):**
1. `P1` reads shared value `10`.
2. `P2` reads shared value `10` (before `P1` writes back).
3. `P1` computes `10 + 5 = 15` and writes `15`.
4. `P2` computes `10 + 3 = 13` and writes `13`.

**Expected result:** `10 + 5 + 3 = 18`  
**Actual result (unsynchronized):** `13` (`P1`'s update is **lost**!)

Enabling mutual exclusion forces `P1` to finish its read–modify–write cycle (`10 → 15`) before `P2` enters (`15 → 18`), eliminating the race condition.

---

#### 10. Buffer Capacity
All bounded IPC channels have a finite **buffer capacity** ($N$ slots):
- **Occupancy ($k$):** Number of slots currently holding data ($0 \le k \le N$).
- **Available Space:** $N - k$ free slots.
- **Empty Condition ($k = 0$):** Receivers/readers cannot consume data.
- **Full Condition ($k = N$):** Senders/writers cannot enqueue new data.

---

#### 11. Advantages and Disadvantages

| Mechanism | Advantages | Disadvantages |
| :--- | :--- | :--- |
| **Shared Memory** | Extremely fast (zero-copy after setup); ideal for large data sets. | Requires explicit synchronization; prone to race conditions if unprotected. |
| **Message Passing** | Safer and easier to program; kernel manages buffering and synchronization; extends to distributed systems. | Higher overhead due to kernel mediation and message copying; bounded queue size. |
| **Pipes** | Simple FIFO interface; lightweight; built into POSIX/Unix shells (`\|`). | Unidirectional (two pipes needed for duplex); unstructured stream; limited buffer capacity. |

---

#### 12. Comparison of IPC Mechanisms

| Parameter | Shared Memory | Message Passing (Queue) | Pipes |
| :--- | :--- | :--- | :--- |
| **Communication Method** | Direct read/write to shared memory region | Kernel-buffered `send()` / `receive()` messages | Kernel-buffered unidirectional FIFO stream |
| **Speed / Overhead** | Fastest (minimal kernel calls) | Moderate (system call + copy per message) | Moderate (system call + copy per read/write) |
| **Synchronization Requirement** | Explicit (Mutex / Semaphore required) | Handled implicitly by OS for queue access | Handled implicitly by OS for FIFO buffer |
| **Buffer Behavior** | Fixed-size addressable slots (in-place updates) | Bounded FIFO queue of discrete messages | Bounded FIFO stream (consumed on read) |
| **Directionality** | Bidirectional (any attached process) | Bidirectional / multi-sender capable | Unidirectional (writer → reader) |
| **Typical Applications** | Video/image buffers, HPC, database caches | Microkernel IPC, task queues, event brokers | Shell pipelines, parent–child streaming |
